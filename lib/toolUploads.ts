import { ensureToolStorage, toolsRoot } from "./toolPersistence";
import { FileStore } from "@tus/file-store";
import { Server } from "@tus/server";
import { createCipheriv, createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { buffer } from "node:stream/consumers";
import { TOOL_UPLOAD_ENDPOINT, TOOL_UPLOAD_MAX_BYTES } from "./toolUploadConfig";
import { deriveToolUploadKey } from "./toolsCrypto";
import { parseZipFilesFromFormData, ToolAccessError, type SaveToolArchiveInput } from "./toolsStorage";

const expiration = 24 * 60 * 60_000;
const validId = /^[a-f0-9]{32}$/;

class EncryptedUploadStore extends FileStore {
  private readonly owner: string;

  constructor(owner: string) {
    super({
      directory: path.join(toolsRoot, ".uploads", owner),
      expirationPeriodInMilliseconds: expiration,
    });
    this.owner = owner;
  }

  private async cipher(id: string, offset: number) {
    const key = await deriveToolUploadKey(this.owner, id);
    const counter = Buffer.alloc(16);
    // Each upload has its own key. Seek to the first unused CTR byte when Tus resumes.
    counter.writeBigUInt64BE(BigInt(Math.floor(offset / 16)), 8);
    const cipher = createCipheriv("aes-256-ctr", key, counter);
    cipher.update(Buffer.alloc(offset % 16));
    return cipher;
  }

  async write(source: Parameters<FileStore["write"]>[0], id: string, offset: number) {
    return super.write(Readable.from(source).compose(await this.cipher(id, offset)), id, offset);
  }

  async readArchive(id: string): Promise<SaveToolArchiveInput> {
    const upload = await this.getUpload(id).catch(() => null);
    const fileName = upload?.metadata?.filename;
    if (!upload || upload.size !== upload.offset || !fileName ||
        Date.now() >= Date.parse(upload.creation_date ?? "") + expiration) {
      throw new ToolAccessError("A ZIP upload is incomplete or has expired. Upload it again.", 409);
    }
    return { fileName, zipBuffer: await buffer(super.read(id).compose(await this.cipher(id, 0))) };
  }

  async prune() {
    await fs.mkdir(this.directory, { recursive: true, mode: 0o700 });
    const ids = await this.configstore.list?.() ?? [];
    for (const id of ids) {
      // Include finished uploads whose admin never submitted the form.
      const upload = await this.getUpload(id).catch(() => null);
      if (upload && Date.now() >= Date.parse(upload.creation_date ?? "") + expiration) {
        await this.remove(id).catch(() => undefined);
      }
    }
  }
}

type UploadSession = { store: EncryptedUploadStore; server: Server; active: Set<string>; prunedAt: number };
const processState = globalThis as typeof globalThis & { toolUploadSessions?: Map<string, UploadSession> };
const sessions = processState.toolUploadSessions ??= new Map<string, UploadSession>();

function getSession(uid: string) {
  const owner = createHash("sha256").update(uid).digest("hex");
  const existing = sessions.get(owner);
  if (existing) return existing;
  const store = new EncryptedUploadStore(owner);
  const server = new Server({
    path: TOOL_UPLOAD_ENDPOINT,
    datastore: store,
    relativeLocation: true,
    maxSize: TOOL_UPLOAD_MAX_BYTES,
    getFileIdFromRequest: (_req, id) => id && validId.test(id) ? id : undefined,
    async onUploadCreate(_req, upload) {
      const filename = upload.metadata?.filename;
      if (!filename || !filename.toLowerCase().endsWith(".zip") || !upload.size) {
        throw { status_code: 400, body: "Select a non-empty ZIP file." };
      }
      return { metadata: { filename } };
    },
  });
  const session: UploadSession = { store, server, active: new Set(), prunedAt: 0 };
  sessions.set(owner, session);
  return session;
}

export async function handleToolUpload(req: Request, uid: string) {
  await ensureToolStorage();
  const session = getSession(uid);
  if (req.method === "POST" && Date.now() - session.prunedAt > 60_000) {
    session.prunedAt = Date.now();
    await session.store.prune();
  }
  return session.server.handleWeb(req);
}

export async function withToolArchives<T>(
  form: FormData,
  uid: string,
  save: (archives: SaveToolArchiveInput[]) => Promise<T>
): Promise<T> {
  const ids = form.getAll("uploadId");
  if (!ids.length) return save(await parseZipFilesFromFormData(form));
  if (!ids.every((id): id is string => typeof id === "string" && validId.test(id)) ||
      new Set(ids).size !== ids.length) {
    throw new ToolAccessError("Invalid ZIP upload reference.", 400);
  }
  await ensureToolStorage();
  const { store, active } = getSession(uid);
  if (ids.some((id) => active.has(id))) {
    throw new ToolAccessError("These ZIPs are already being saved.", 409);
  }
  ids.forEach((id) => active.add(id));
  try {
    const archives = [];
    for (const id of ids) archives.push(await store.readArchive(id));
    const result = await save(archives);
    await Promise.allSettled(ids.map((id) => store.remove(id)));
    return result;
  } finally {
    ids.forEach((id) => active.delete(id));
  }
}
