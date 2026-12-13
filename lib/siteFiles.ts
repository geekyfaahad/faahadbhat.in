import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { limitedEntry } from "./zipEntry";
import { changeContent, contentDir, InputError, type SitePage } from "./content";
import { readZipEntries } from "./toolsStorage";

export const previewPolicy = "sandbox allow-scripts; default-src 'none'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline' https:; font-src 'self' data: https:; script-src 'self' 'unsafe-inline'; media-src 'self' blob:; frame-ancestors 'self'; form-action 'none'; object-src 'none'; base-uri 'self'";

export function pageFile(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new InputError("Page not found.", 404);
  return path.join(contentDir, id + ".zip");
}

export async function createPage(req: Request) {
  const form = await req.formData();
  const slug = form.get("slug");
  const zip = form.get("file");
  if (typeof slug !== "string" || !/^[a-z0-9][a-z0-9_-]{0,79}$/.test(slug) ||
      ["api","admin","about","blog","tools","contact","work","login","page-generator","icons"].includes(slug)) {
    throw new InputError("Choose a unique lowercase URL using letters, numbers, hyphens or underscores.");
  }
  if (!(zip instanceof File) || !zip.size || zip.size > 32 * 1024 * 1024) {
    throw new InputError("Choose a ZIP file up to 32 MiB.");
  }
  const bytes = Buffer.from(await zip.arrayBuffer());
  const entries = await readZipEntries(bytes).catch(() => { throw new InputError("Could not open this ZIP."); });
  if (!entries.some(e => e.name === "index.html")) throw new InputError("Include index.html at the root of the site.");
  if (entries.length > 1500) throw new InputError("This site contains too many assets.");
  const files = [];
  let total = 0;
  for (const { name, entry } of entries) {
    const size = (await limitedEntry(entry)).length;
    total += size;
    if (total > 100 * 1024 * 1024) throw new InputError("Extracted site exceeds 100 MiB.");
    files.push({ path: name, size });
  }
  const page: SitePage = { id: randomUUID(), slug, files, createdAt: new Date().toISOString() };
  await fs.mkdir(contentDir, { recursive: true, mode: 0o700 });
  await fs.writeFile(pageFile(page.id), bytes, { flag: "wx", mode: 0o600 });
  try {
    return await changeContent(({ pages }) => {
      if (pages.some(item => item.slug === slug)) throw new InputError("That URL is already taken.", 409);
      pages.unshift(page);
      return page;
    });
  } catch (error) {
    await fs.rm(pageFile(page.id), { force: true });
    throw error;
  }
}
