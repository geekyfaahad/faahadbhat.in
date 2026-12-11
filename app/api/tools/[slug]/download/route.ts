import { NextResponse } from "next/server";
import { Uint8ArrayReader, Uint8ArrayWriter, ZipWriter } from "@zip.js/zip.js";
import {
  authorizeToolPassword,
  TOOL_PRIVATE_HEADERS,
  toolAccessErrorResponse,
} from "../../../../../lib/toolsAccess";
import {
  buildBundleZipBuffer,
  getToolArchives,
  getToolBySlug,
  readToolZipBuffer,
  ToolAccessError,
} from "../../../../../lib/toolsStorage";
import { verifyToolsAdminRequest } from "../../../../../lib/verifyAdminToken";

export const runtime = "nodejs";

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const tool = await getToolBySlug(slug);
    if (!tool || (!tool.published && !(await verifyToolsAdminRequest(req)))) {
      throw new ToolAccessError("Tool not found.", 404);
    }

    const { searchParams } = new URL(req.url);
    const requestedFile = searchParams.get("file");
    const archives = getToolArchives(tool);
    const downloadAll = searchParams.get("all") === "1" || (!requestedFile && archives.length > 1);
    const { password, dek } = await authorizeToolPassword(req, tool);

    const targetArchive = requestedFile
      ? archives.find((a) => a.safeFileName === requestedFile || a.fileName === requestedFile)
      : archives[0];

    const download = downloadAll ? {
      buffer: await buildBundleZipBuffer(tool, dek),
      innerName: "bundle.zip",
      fileName: `${tool.slug}-bundle.zip`,
    } : {
      buffer: targetArchive && await readToolZipBuffer(tool, targetArchive, dek),
      innerName: "package.zip",
      fileName: targetArchive?.safeFileName,
    };
    if (!download.buffer || !download.fileName) {
      throw new ToolAccessError("Requested archive not found.", 404);
    }

    // Encrypt the original ZIP as a single entry so its own file names are encrypted too.
    const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
    await writer.add(
      download.innerName,
      new Uint8ArrayReader(download.buffer),
      { password, encryptionStrength: 3, zipCrypto: false, level: 0 }
    );
    const encryptedZip = await writer.close();

    return new NextResponse(encryptedZip, {
      headers: {
        ...TOOL_PRIVATE_HEADERS,
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(download.fileName)}"`,
        "Content-Length": String(encryptedZip.byteLength),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return toolAccessErrorResponse(error, "Failed to download archive.");
  }
}
