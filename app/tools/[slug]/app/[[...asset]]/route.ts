import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  authorizeToolPassword,
  TOOL_PRIVATE_HEADERS,
  toolAccessErrorResponse,
} from "../../../../../lib/toolsAccess";
import {
  sealUnlockCookie,
  TOOL_PREVIEW_COOKIE,
  TOOL_UNLOCK_TTL_SECONDS,
  unsealUnlockCookie,
} from "../../../../../lib/toolsCrypto";
import { getToolBySlug, readToolSiteAsset, ToolAccessError } from "../../../../../lib/toolsStorage";

export const runtime = "nodejs";

function injectBaseHref(html: string, slug: string): string {
  if (/<base\s/i.test(html)) return html;
  const baseTag = `<base href="/tools/${encodeURIComponent(slug)}/app/">`;
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (match) => `${match}\n  ${baseTag}`);
  }
  return `${baseTag}\n${html}`;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string; asset?: string[] }> }
) {
  try {
    const { slug, asset } = await context.params;
    const tool = await getToolBySlug(slug);
    if (!tool?.published || !tool.hasWebApp) throw new ToolAccessError("Tool web app not found.", 404);
    if (!tool.encryption) throw new ToolAccessError("The owner needs to set a password for this tool.", 423);
    const dek = await unsealUnlockCookie(tool.slug, tool.encryption, req.cookies.get(TOOL_PREVIEW_COOKIE)?.value);
    if (!dek) throw new ToolAccessError("Unlock the preview on the tool page.", 401);

    const isEntry = !asset || asset.length === 0;
    const result = await readToolSiteAsset(tool, asset ?? [], dek);
    if (!result) throw new ToolAccessError("Asset not found.", 404);

    const body =
      isEntry && result.mimeType.startsWith("text/html")
        ? Buffer.from(injectBaseHref(result.buffer.toString("utf8"), tool.slug), "utf8")
        : result.buffer;

    return new NextResponse(new Uint8Array(body), {
      status: 200,
      headers: {
        "Content-Type": result.mimeType,
        "X-Content-Type-Options": "nosniff",
        ...TOOL_PRIVATE_HEADERS,
      },
    });
  } catch (error) {
    return toolAccessErrorResponse(error, "Failed to load tool asset.");
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string; asset?: string[] }> }
) {
  try {
    const { slug, asset } = await context.params;
    const tool = await getToolBySlug(slug);
    if (asset?.length || !tool?.published || !tool.hasWebApp) {
      throw new ToolAccessError("Tool web app not found.", 404);
    }
    if (!tool.encryption) throw new ToolAccessError("The owner needs to set a password for this tool.", 423);
    const { dek } = await authorizeToolPassword(req, tool);
    const response = new NextResponse(null, { status: 204, headers: TOOL_PRIVATE_HEADERS });
    response.cookies.set(TOOL_PREVIEW_COOKIE, await sealUnlockCookie(tool.slug, tool.encryption, dek), {
      path: `/tools/${encodeURIComponent(tool.slug)}/app`,
      maxAge: TOOL_UNLOCK_TTL_SECONDS,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });
    return response;
  } catch (error) {
    return toolAccessErrorResponse(error, "Failed to unlock tool preview.");
  }
}
