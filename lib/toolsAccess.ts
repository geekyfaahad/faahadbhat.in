import { NextResponse } from "next/server";
import { isToolPassword, TOOL_PASSWORD_REQUEST_MAX_BYTES } from "./toolPassword";
import { unwrapDekWithPassword } from "./toolsCrypto";
import { ToolAccessError, type ToolRecord } from "./toolsStorage";

export const TOOL_PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

export function toolAccessErrorResponse(error: unknown, fallback: string) {
  if (error instanceof ToolAccessError) {
    return NextResponse.json({ error: error.message }, {
      status: error.status,
      headers: {
        ...TOOL_PRIVATE_HEADERS,
        ...(error.status === 429 ? { "Retry-After": "60" } : {}),
      },
    });
  }
  console.error(fallback, error);
  return NextResponse.json({ error: fallback }, { status: 500, headers: TOOL_PRIVATE_HEADERS });
}

const windowMs = 60_000;
const maxAttempts = 10;
const toolsProcess = globalThis as typeof globalThis & {
  toolPasswordChecks?: {
    attempts: Map<string, { expiresAt: number; count: number }>;
    inFlight: number;
  };
};
const checks = toolsProcess.toolPasswordChecks ??= { attempts: new Map(), inFlight: 0 };

async function readPassword(req: Request): Promise<unknown> {
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    throw new ToolAccessError("Submit the tool password as JSON.", 400);
  }
  const reader = req.body?.getReader();
  if (!reader) return;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > TOOL_PASSWORD_REQUEST_MAX_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw new ToolAccessError("Password request is too large.", 413);
      }
      chunks.push(value);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8"))?.password;
    } catch {
      throw new ToolAccessError("Invalid password request.", 400);
    }
  } finally {
    reader.releaseLock();
  }
}

export async function authorizeToolPassword(req: Request, tool: ToolRecord) {
  if (!tool.encryption) {
    throw new ToolAccessError("The owner needs to set a password for this tool.", 423);
  }
  const password = await readPassword(req);
  if (!isToolPassword(password)) throw new ToolAccessError("Incorrect tool password.", 401);

  const now = Date.now();
  for (const [slug, entry] of checks.attempts) {
    if (entry.expiresAt <= now) checks.attempts.delete(slug);
  }
  const entry = checks.attempts.get(tool.slug) ?? { expiresAt: now + windowMs, count: 0 };
  if (entry.count >= maxAttempts || checks.inFlight >= 4) {
    throw new ToolAccessError("Too many password attempts. Try again in a minute.", 429);
  }
  checks.attempts.set(tool.slug, entry);
  entry.count += 1;
  checks.inFlight += 1;
  try {
    const dek = await unwrapDekWithPassword(tool.slug, password, tool.encryption);
    if (!dek) throw new ToolAccessError("Incorrect tool password.", 401);
    entry.count -= 1;
    return { password, dek };
  } finally {
    checks.inFlight -= 1;
  }
}
