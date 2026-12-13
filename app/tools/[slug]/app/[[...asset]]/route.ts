import { randomBytes } from "node:crypto";
import { previewPolicy } from "../../../../../lib/siteFiles";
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

// Opaque sandbox frames cannot send the site's cookies on subresource requests.
// Hand out an expiring reference to the sealed preview grant for this tool only.
// The reference contains no password, decryption key or admin session.
type AssetGrant = { slug: string; sealed: string; expires: number };
const grants = new Map<string, AssetGrant>();

function assetRoot(slug: string, sealed: string) {
  const now = Date.now();
  for (const [key, grant] of grants) if (grant.expires <= now) grants.delete(key);
  if (grants.size >= 512) grants.delete(grants.keys().next().value!);
  const id = randomBytes(24).toString("base64url");
  grants.set(id, { slug, sealed, expires: now + TOOL_UNLOCK_TTL_SECONDS * 1000 });
  return "/tools/" + encodeURIComponent(slug) + "/app/_preview/" + id + "/";
}

function assetGrant(req: NextRequest, slug: string, id: string) {
  const grant = grants.get(id);
  const dest = req.headers.get("sec-fetch-dest");
  if (!grant || grant.slug !== slug || grant.expires <= Date.now() ||
      !dest || !["image", "style", "font", "script", "audio", "video", "track", "iframe"].includes(dest)) {
    throw new ToolAccessError("Unlock the preview on the tool page.", 401);
  }
  return grant.sealed;
}

function injectBaseHref(html: string, root: string): string {
  const baseTag = '<base href="' + root + '">';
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
    const isEntry = !asset?.length;
    const scoped = asset?.[0] === "_preview";
    const token = scoped ? assetGrant(req, slug, asset[1]) : req.cookies.get(TOOL_PREVIEW_COOKIE)?.value;
    const segments = scoped ? asset.slice(2) : asset ?? [];
    if (scoped && !segments.length) throw new ToolAccessError("Asset not found.", 404);
    const dek = await unsealUnlockCookie(tool.slug, tool.encryption, token);
    if (!dek) throw new ToolAccessError("Unlock the preview on the tool page.", 401);

    const result = await readToolSiteAsset(tool, segments, dek);
    if (!result) throw new ToolAccessError("Asset not found.", 404);

    const body =
      isEntry && result.mimeType.startsWith("text/html")
        ? Buffer.from(injectBaseHref(result.buffer.toString("utf8"), assetRoot(tool.slug, token!)), "utf8")
        : result.buffer;

    return new NextResponse(new Uint8Array(body), {
      status: 200,
      headers: {
        "Content-Type": result.mimeType,
        "Content-Security-Policy": previewPolicy.replaceAll(" https:", ""),
        ...(scoped && req.headers.get("origin") === "null" ? { "Access-Control-Allow-Origin": "null" } : {}),
        "Referrer-Policy": "no-referrer",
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
    const token = await sealUnlockCookie(tool.slug, tool.encryption, dek);
    response.cookies.set(TOOL_PREVIEW_COOKIE, token, {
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
