import { NextResponse } from "next/server";
import {
  buildBundleZipBuffer,
  getToolArchives,
  getToolBySlug,
  readToolZipBuffer,
} from "../../../../../lib/toolsStorage";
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

    const { searchParams } = new URL(req.url);
    const requestedFile = searchParams.get("file");
    const downloadAll = searchParams.get("all") === "1";
    const archives = getToolArchives(tool);

    if (downloadAll || (!requestedFile && archives.length > 1)) {
      const bundleBuf = await buildBundleZipBuffer(tool);
      if (!bundleBuf) {
        return NextResponse.json({ error: "Archive files missing" }, { status: 404 });
      }
      return new NextResponse(new Uint8Array(bundleBuf), {
        status: 200,
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": `attachment; filename="${tool.slug}-bundle.zip"`,
          "Content-Length": String(bundleBuf.byteLength),
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const targetArchive = requestedFile
      ? archives.find((a) => a.safeFileName === requestedFile || a.fileName === requestedFile)
      : archives[0];

    if (!targetArchive) {
      return NextResponse.json({ error: "Requested archive not found" }, { status: 404 });
    }

    const zipBuffer = await readToolZipBuffer(tool.slug, targetArchive.safeFileName);
    if (!zipBuffer) {
      return NextResponse.json({ error: "Archive file missing" }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${targetArchive.safeFileName}"`,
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
