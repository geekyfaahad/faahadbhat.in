import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const TOOLS_ADMIN_COOKIE = "tools_admin_session";
export const TOOLS_ADMIN_SESSION_SECONDS = 8 * 60 * 60;
export const TOOLS_ADMIN_PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

function adminConfig() {
  const username = process.env.TOOLS_ADMIN_USERNAME;
  const password = process.env.TOOLS_ADMIN_PASSWORD;
  const secret = process.env.TOOLS_ADMIN_SESSION_SECRET;
  if (!username || !password || !secret || Buffer.byteLength(secret) < 32) return null;
  return { username, password, secret };
}

function digest(value: string, secret: string | Buffer): Buffer {
  return createHmac("sha256", secret).update(value).digest();
}

function signSession(payload: string, config: NonNullable<ReturnType<typeof adminConfig>>) {
  const key = digest(JSON.stringify([config.username, config.password]), config.secret);
  return digest(payload, key);
}

export function toolsAdminRequestIsSameOrigin(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  return !site || site === "same-origin" || site === "none";
}

export function toolsAdminError(error: string, status: number) {
  return Response.json({ error }, { status, headers: TOOLS_ADMIN_PRIVATE_HEADERS });
}

export function toolsAdminIsConfigured() {
  return Boolean(adminConfig());
}

export function createToolsAdminSession(username: unknown, password: unknown) {
  const config = adminConfig();
  if (!config || typeof username !== "string" || typeof password !== "string") return null;
  const supplied = digest(JSON.stringify([username, password]), config.secret);
  const expected = digest(JSON.stringify([config.username, config.password]), config.secret);
  if (!timingSafeEqual(supplied, expected)) return null;
  const expiresAt = Date.now() + TOOLS_ADMIN_SESSION_SECONDS * 1000;
  const payload = `${expiresAt}.${randomBytes(24).toString("base64url")}`;
  const token = `${payload}.${signSession(payload, config).toString("base64url")}`;
  return { username: config.username, token };
}

export function verifyToolsAdminRequest(req: Request): { username: string; localId: string } | null {
  const config = adminConfig();
  if (!config) return null;
  if (req.method !== "GET" && req.method !== "HEAD" && !toolsAdminRequestIsSameOrigin(req)) return null;
  const cookie = req.headers.get("cookie")?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${TOOLS_ADMIN_COOKIE}=`));
  const token = cookie?.slice(TOOLS_ADMIN_COOKIE.length + 1);
  if (!token || !/^\d{13}\.[\w-]{32}\.[\w-]{43}$/.test(token)) return null;
  const [expiresAt, nonce, signature] = token.split(".");
  if (Number(expiresAt) <= Date.now()) return null;
  const expected = signSession(`${expiresAt}.${nonce}`, config).toString("base64url");
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  return { username: config.username, localId: config.username };
}

export function getToolsAdminAccess(req: Request):
  { user: { username: string; localId: string }; response?: never } |
  { user?: never; response: Response } {
  if (!toolsAdminIsConfigured()) {
    return { response: toolsAdminError("Configure the Tools Manager credentials in the server’s .env file.", 503) };
  }
  if (req.method !== "GET" && req.method !== "HEAD" && !toolsAdminRequestIsSameOrigin(req)) {
    return { response: toolsAdminError("This request must come from Tools Manager on this site.", 403) };
  }
  const user = verifyToolsAdminRequest(req);
  if (!user) return { response: toolsAdminError("Sign in to Tools Manager to continue.", 401) };
  return { user };
}
