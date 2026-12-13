import { ensureToolStorage, toolsRoot } from "./toolPersistence";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  scrypt as nodeScrypt,
} from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { isToolPassword, TOOL_PASSWORD_INVALID_MESSAGE } from "./toolPassword";

export interface ToolEncryptionMeta {
  algorithm: "aes-256-gcm";
  salt: string;
  wrappedDek: string;
}

const scrypt = promisify(nodeScrypt) as (
  password: string,
  salt: Buffer,
  keyLength: number,
  options: { N: number; r: number; p: number; maxmem: number }
) => Promise<Buffer>;

const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;
const COOKIE_SECRET_PATH = path.join(toolsRoot, ".cookie-secret");
export const TOOL_PREVIEW_COOKIE = "tool_preview";
export const TOOL_UNLOCK_TTL_SECONDS = 15 * 60;

export function encryptWithKey(plaintext: Buffer, key: Buffer, context: string): Buffer {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context));
  const ciphertext = cipher.update(plaintext);
  const final = cipher.final();
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext, final]);
}

export function decryptWithKey(payload: Buffer, key: Buffer, context: string): Buffer {
  if (payload.byteLength < IV_BYTES + TAG_BYTES) {
    throw new Error("Invalid encrypted payload");
  }
  const iv = payload.subarray(0, IV_BYTES);
  const tag = payload.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const ciphertext = payload.subarray(IV_BYTES + TAG_BYTES);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

function derivePasswordKey(password: string, salt: Buffer) {
  return scrypt(password, salt, KEY_BYTES, { N: 32768, r: 8, p: 3, maxmem: 48 * 1024 * 1024 });
}

export async function createPasswordProtection(slug: string, password: string) {
  if (!isToolPassword(password)) {
    throw new Error(TOOL_PASSWORD_INVALID_MESSAGE);
  }
  const salt = randomBytes(16);
  const dek = randomBytes(KEY_BYTES);
  const kek = await derivePasswordKey(password, salt);
  const encryption: ToolEncryptionMeta = {
    algorithm: "aes-256-gcm",
    salt: salt.toString("base64"),
    wrappedDek: encryptWithKey(dek, kek, slug).toString("base64"),
  };
  return { dek, encryption };
}

export async function unwrapDekWithPassword(
  slug: string,
  password: unknown,
  encryption: ToolEncryptionMeta
): Promise<Buffer | null> {
  if (!isToolPassword(password) || encryption.algorithm !== "aes-256-gcm") return null;
  const salt = Buffer.from(encryption.salt, "base64");
  const kek = await derivePasswordKey(password, salt);
  try {
    const dek = decryptWithKey(Buffer.from(encryption.wrappedDek, "base64"), kek, slug);
    return dek.byteLength === KEY_BYTES ? dek : null;
  } catch {
    return null;
  }
}

async function loadCookieSecret(): Promise<Buffer> {
  await ensureToolStorage();
  if (process.env.TOOLS_COOKIE_SECRET) {
    return createHash("sha256").update(process.env.TOOLS_COOKIE_SECRET).digest();
  }
  try {
    const secret = await fs.readFile(COOKIE_SECRET_PATH);
    if (secret.byteLength !== KEY_BYTES) throw new Error("Invalid tool preview cookie key");
    return secret;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  // Publish a complete key atomically when two workers unlock previews at once.
  const secret = randomBytes(KEY_BYTES);
  const temp = `${COOKIE_SECRET_PATH}.${randomBytes(12).toString("hex")}`;
  await fs.writeFile(temp, secret, { mode: 0o600, flag: "wx" });
  try {
    await fs.link(temp, COOKIE_SECRET_PATH);
    return secret;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    return loadCookieSecret();
  } finally {
    await fs.unlink(temp);
  }
}

export async function deriveToolUploadKey(owner: string, id: string): Promise<Buffer> {
  return createHmac("sha256", await loadCookieSecret())
    .update(JSON.stringify(["tool-upload", owner, id]))
    .digest();
}

export async function sealUnlockCookie(slug: string, encryption: ToolEncryptionMeta, dek: Buffer) {
  const secret = await loadCookieSecret();
  const expiry = Buffer.alloc(8);
  expiry.writeBigUInt64BE(BigInt(Date.now() + TOOL_UNLOCK_TTL_SECONDS * 1000));
  const context = `${slug}:${encryption.wrappedDek}`;
  return encryptWithKey(Buffer.concat([expiry, dek]), secret, context).toString("base64url");
}

export async function unsealUnlockCookie(
  slug: string,
  encryption: ToolEncryptionMeta,
  value: string | undefined
): Promise<Buffer | null> {
  if (!value || value.length > 100) return null;
  try {
    const secret = await loadCookieSecret();
    const context = `${slug}:${encryption.wrappedDek}`;
    const payload = decryptWithKey(Buffer.from(value, "base64url"), secret, context);
    if (payload.byteLength !== 8 + KEY_BYTES || payload.readBigUInt64BE() <= BigInt(Date.now())) {
      return null;
    }
    return payload.subarray(8);
  } catch {
    return null;
  }
}
