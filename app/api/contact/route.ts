import { randomUUID } from "node:crypto";
import { adminApi, apiError, changeContent, field, InputError, readContent, readJson } from "../../../lib/content";
import { toolsAdminRequestIsSameOrigin } from "../../../lib/toolsAdminSession";

export function GET(req: Request) {
  return adminApi(req, async () => ({ messages: (await readContent()).messages }));
}

const submissions: number[] = [];

export async function POST(req: Request) {
  try {
    if (!toolsAdminRequestIsSameOrigin(req)) throw new InputError("Send your message from this site.", 403);
    const body = await readJson(req, 24000);
    const name = field(body.name, "name", 100);
    const email = field(body.email, "email address", 254);
    const message = field(body.message, "message", 4000);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError("Check your email address.");
    const now = Date.now();
    while (submissions.length && submissions[0] < now - 60000) submissions.shift();
    if (submissions.length >= 12) throw new InputError("Please try again in a minute.", 429);
    submissions.push(now);
    await changeContent(({ messages }) => {
      if (messages.length >= 2000) throw new InputError("The inbox is full. Please use email.", 503);
      if (messages.some(m => m.email === email && m.message === message && Date.parse(m.createdAt) > now - 60000)) return;
      messages.unshift({ id: randomUUID(), name, email, message, createdAt: new Date(now).toISOString() });
    });
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}

export function DELETE(req: Request) {
  return adminApi(req, async () => {
    const { id } = await readJson(req);
    return changeContent(content => {
      content.messages = content.messages.filter(m => m.id !== id);
      return { ok: true };
    });
  });
}
