import { NextResponse } from "next/server";
import { getToolBySlug, readToolSiteAsset } from "../../../../../lib/toolsStorage";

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
  _req: Request,
  context: { params: Promise<{ slug: string; asset?: string[] }> }
) {
  try {
    const { slug, asset } = await context.params;
    const tool = await getToolBySlug(slug);
    if (!tool || !tool.published || !tool.hasWebApp) {
      return NextResponse.json({ error: "Tool web app not found" }, { status: 404 });
    }

    const isEntry = !asset || asset.length === 0;
    const requested = isEntry ? [tool.entryFile || "index.html"] : asset;
    const result = await readToolSiteAsset(tool.slug, requested);
    if (!result) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }

    const body =
      isEntry && result.mimeType.startsWith("text/html")
        ? Buffer.from(injectBaseHref(result.buffer.toString("utf8"), tool.slug), "utf8")
        : result.buffer;

    return new NextResponse(new Uint8Array(body), {
      status: 200,
      headers: {
        "Content-Type": result.mimeType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load tool asset", details: String(error) },
      { status: 500 }
    );
  }
}
