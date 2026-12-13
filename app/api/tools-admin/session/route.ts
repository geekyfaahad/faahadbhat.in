import { NextResponse } from "next/server";
import {
  createToolsAdminSession,
  endAdminSession,
  getToolsAdminAccess,
  TOOLS_ADMIN_COOKIE,
  TOOLS_ADMIN_PRIVATE_HEADERS,
  TOOLS_ADMIN_SESSION_SECONDS,
  toolsAdminError,
  toolsAdminIsConfigured,
  toolsAdminRequestIsSameOrigin,
} from "../../../../lib/toolsAdminSession";

export const runtime = "nodejs";

const windowMs = 60_000;
const maxFailures = 10;
const processState = globalThis as typeof globalThis & {
  toolsLoginFailures?: { count: number; resetAt: number };
};
const failures = processState.toolsLoginFailures ??= { count: 0, resetAt: 0 };

async function readCredentials(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        void reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function sessionResponse(username: string | null, token: string, maxAge: number) {
  const response = NextResponse.json({ username }, { headers: TOOLS_ADMIN_PRIVATE_HEADERS });
  response.cookies.set(TOOLS_ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge,
  });
  return response;
}

export function GET(req: Request) {
  const access = getToolsAdminAccess(req);
  if (access.response) return access.response;
  return Response.json({ username: access.user.username }, { headers: TOOLS_ADMIN_PRIVATE_HEADERS });
}

export async function POST(req: Request) {
  if (!toolsAdminRequestIsSameOrigin(req)) return toolsAdminError("Open site admin on this site to sign in.", 403);
  if (!toolsAdminIsConfigured()) return toolsAdminError("Configure the site admin credentials in the server’s .env file.", 503);
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return toolsAdminError("Invalid sign-in request.", 400);
  }

  const body = await readCredentials(req);
  const now = Date.now();
  if (failures.resetAt <= now) {
    failures.count = 0;
    failures.resetAt = now + windowMs;
  }
  if (failures.count >= maxFailures) return toolsAdminError("Too many sign-in attempts. Try again in a minute.", 429);

  const session = createToolsAdminSession(body?.username, body?.password);
  if (!session) {
    failures.count += 1;
    return toolsAdminError("Incorrect username or password.", 401);
  }
  failures.count = 0;
  return sessionResponse(session.username, session.token, TOOLS_ADMIN_SESSION_SECONDS);
}

export function DELETE(req: Request) {
  if (!toolsAdminRequestIsSameOrigin(req)) return toolsAdminError("Open site admin on this site to sign out.", 403);
  endAdminSession(req);
  return sessionResponse(null, "", 0);
}
