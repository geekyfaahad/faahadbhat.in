import { NextResponse } from "next/server";
import { getToolBySlug, readToolZipBuffer } from "../../../../../lib/toolsStorage";
import { verifyAdminRequest } from "../../../../../lib/verifyAdminToken";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const tool = await getToolBySlug(slug);
    if (!tool) {
      return NextResponse.json({ error: "Tool not found" }, { status: 404 });
    }

    if (!tool.published) {
      const admin = await verifyAdminRequest(req);
      if (!admin) {
        return NextResponse.json({ error: "Tool not found" }, { status: 404 });
      }
    }

    const zipBuffer = await readToolZipBuffer(tool.slug);
    if (!zipBuffer) {
      return NextResponse.json({ error: "Archive file missing" }, { status: 404 });
    }

    const safeFileName = (tool.zipFileName || `${tool.slug}.zip`).replace(/[^a-zA-Z0-9._-]/g, "_");
    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${safeFileName}"`,
        "Content-Length": String(zipBuffer.byteLength),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to download archive", details: String(error) },
      { status: 500 }
    );
  }
}
