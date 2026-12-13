import fs from "node:fs/promises";
import { apiError, InputError, readContent } from "../../../../../../lib/content";
import { pageFile, previewPolicy } from "../../../../../../lib/siteFiles";
import { MIME_TYPES, readZipEntries } from "../../../../../../lib/toolsStorage";
import { limitedEntry } from "../../../../../../lib/zipEntry";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string; asset: string[] }> }) {
  try {
    const { id, asset } = await params;
    const page = (await readContent()).pages.find(p => p.id === id);
    const name = asset.join("/");
    if (!page?.files.some(f => f.path === name)) throw new InputError("Asset not found.", 404);
    const entries = await readZipEntries(await fs.readFile(pageFile(id)));
    const match = entries.find(file => file.name === name);
    if (!match) throw new InputError("Asset not found.", 404);
    const ext = name.split(".").pop()!.toLowerCase();
    return new Response(new Uint8Array(await limitedEntry(match.entry)), {
      headers: {
        "Content-Type": Object.hasOwn(MIME_TYPES, ext) ? MIME_TYPES[ext] : "application/octet-stream",
        "Content-Security-Policy": previewPolicy,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
