import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";

export interface ToolRecord {
  slug: string;
  name: string;
  description: string;
  category: string;
  version: string;
  tags: string[];
  zipFileName: string;
  zipSize: number;
  hasWebApp: boolean;
  entryFile: string | null;
  files: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

const TOOLS_ROOT = path.resolve(process.cwd(), "data", "tools");
const MANIFEST_PATH = path.join(TOOLS_ROOT, "tools.json");

const MIME_TYPES: Record<string, string> = {
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "application/javascript; charset=utf-8",
  mjs: "application/javascript; charset=utf-8",
  json: "application/json; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  webp: "image/webp",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
  otf: "font/otf",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  pdf: "application/pdf",
  xml: "application/xml; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  csv: "text/csv; charset=utf-8",
};

export function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).slice(1).toLowerCase();
  return MIME_TYPES[ext] || "application/octet-stream";
}

export function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function assertValidSlug(slug: string): string {
  const clean = sanitizeSlug(slug);
  if (!clean || clean !== slug || !/^[a-z0-9][a-z0-9-_]*$/.test(clean)) {
    throw new Error("Invalid tool slug");
  }
  return clean;
}

function getToolDir(slug: string): string {
  const clean = assertValidSlug(slug);
  const resolved = path.resolve(TOOLS_ROOT, clean);
  if (!resolved.startsWith(TOOLS_ROOT + path.sep)) {
    throw new Error("Invalid tool directory");
  }
  return resolved;
}

async function ensureStorageReady(): Promise<void> {
  await fs.mkdir(TOOLS_ROOT, { recursive: true });
}

export async function readToolsManifest(): Promise<ToolRecord[]> {
  await ensureStorageReady();
  try {
    const raw = await fs.readFile(MANIFEST_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ToolRecord[]) : [];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

async function writeToolsManifest(records: ToolRecord[]): Promise<void> {
  await ensureStorageReady();
  const tempPath = `${MANIFEST_PATH}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(records, null, 2), "utf8");
  await fs.rename(tempPath, MANIFEST_PATH);
}

export async function getToolBySlug(slug: string): Promise<ToolRecord | null> {
  const clean = sanitizeSlug(slug);
  if (!clean) return null;
  const records = await readToolsManifest();
  return records.find((t) => t.slug === clean) ?? null;
}

/**
 * Normalizes zip entries, unwrapping a single common root folder (e.g. `tool/index.html`)
 * and rejecting traversal or hidden macOS metadata entries.
 */
async function extractZipEntries(zipBuffer: Buffer) {
  const zip = await JSZip.loadAsync(zipBuffer);
  const rawEntries: Array<{ normalized: string; entry: JSZip.JSZipObject }> = [];

  for (const [entryPath, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    const normalized = entryPath.replace(/\\/g, "/").replace(/^\/+/, "");
    const parts = normalized.split("/").filter(Boolean);
    if (parts.length === 0) continue;
    if (parts.some((p) => p === ".." || p === "." || p === "__MACOSX" || p.startsWith("."))) {
      continue;
    }
    rawEntries.push({ normalized: parts.join("/"), entry });
  }

  if (rawEntries.length === 0) {
    throw new Error("Zip archive contains no usable files");
  }

  const firstSegments = new Set(rawEntries.map((e) => e.normalized.split("/")[0]));
  const allNestedUnderSingleRoot =
    firstSegments.size === 1 && rawEntries.every((e) => e.normalized.includes("/"));

  const prefixToStrip = allNestedUnderSingleRoot ? `${[...firstSegments][0]}/` : "";

  const files: Array<{ relPath: string; buffer: Buffer }> = [];
  for (const item of rawEntries) {
    const relPath = prefixToStrip
      ? item.normalized.slice(prefixToStrip.length)
      : item.normalized;
    if (!relPath) continue;
    const buffer = await item.entry.async("nodebuffer");
    files.push({ relPath, buffer });
  }

  return files;
}

export interface SaveToolInput {
  slug: string;
  name: string;
  description: string;
  category: string;
  version: string;
  tags: string[];
  published: boolean;
  zipFileName: string;
  zipBuffer: Buffer;
}

export async function saveToolFromZip(input: SaveToolInput): Promise<ToolRecord> {
  const slug = assertValidSlug(input.slug);
  const records = await readToolsManifest();
  if (records.some((r) => r.slug === slug)) {
    throw new Error(`A tool with slug "${slug}" already exists.`);
  }

  const extracted = await extractZipEntries(input.zipBuffer);
  const toolDir = getToolDir(slug);
  const siteDir = path.join(toolDir, "site");
  const zipPath = path.join(toolDir, "package.zip");

  await fs.mkdir(siteDir, { recursive: true });
  await fs.writeFile(zipPath, input.zipBuffer);

  const filePaths: string[] = [];
  try {
    for (const file of extracted) {
      const dest = path.resolve(siteDir, file.relPath);
      if (!dest.startsWith(siteDir + path.sep)) {
        throw new Error(`Unsafe file path inside zip: ${file.relPath}`);
      }
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, file.buffer);
      filePaths.push(file.relPath);
    }

    const entryFile =
      filePaths.find((f) => f.toLowerCase() === "index.html") ||
      filePaths.find((f) => f.toLowerCase() === "index.htm") ||
      null;

    const now = new Date().toISOString();
    const record: ToolRecord = {
      slug,
      name: input.name.trim() || slug,
      description: input.description.trim(),
      category: input.category.trim() || "Utility",
      version: input.version.trim() || "1.0.0",
      tags: input.tags,
      zipFileName: input.zipFileName || `${slug}.zip`,
      zipSize: input.zipBuffer.byteLength,
      hasWebApp: Boolean(entryFile),
      entryFile,
      files: filePaths.sort(),
      published: input.published,
      createdAt: now,
      updatedAt: now,
    };

    const updated = [record, ...records];
    await writeToolsManifest(updated);
    return record;
  } catch (err) {
    await fs.rm(toolDir, { recursive: true, force: true }).catch(() => undefined);
    throw err;
  }
}

export async function updateToolMetadata(
  slug: string,
  updates: Partial<Pick<ToolRecord, "name" | "description" | "category" | "version" | "tags" | "published">>
): Promise<ToolRecord | null> {
  const clean = assertValidSlug(slug);
  const records = await readToolsManifest();
  const idx = records.findIndex((r) => r.slug === clean);
  if (idx === -1) return null;

  const updatedRecord: ToolRecord = {
    ...records[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  records[idx] = updatedRecord;
  await writeToolsManifest(records);
  return updatedRecord;
}

export async function deleteToolBySlug(slug: string): Promise<boolean> {
  const clean = assertValidSlug(slug);
  const records = await readToolsManifest();
  const exists = records.some((r) => r.slug === clean);
  if (!exists) return false;

  const nextRecords = records.filter((r) => r.slug !== clean);
  await writeToolsManifest(nextRecords);

  const toolDir = getToolDir(clean);
  await fs.rm(toolDir, { recursive: true, force: true });
  return true;
}

export async function readToolZipBuffer(slug: string): Promise<Buffer | null> {
  const toolDir = getToolDir(slug);
  const zipPath = path.join(toolDir, "package.zip");
  try {
    return await fs.readFile(zipPath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

export async function readToolSiteAsset(
  slug: string,
  relSegments: string[]
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const toolDir = getToolDir(slug);
  const siteDir = path.join(toolDir, "site");
  const cleanSegments = relSegments.filter((s) => s && s !== "." && s !== "..");
  const targetRel = cleanSegments.length > 0 ? cleanSegments.join("/") : "index.html";
  const resolved = path.resolve(siteDir, targetRel);

  if (!resolved.startsWith(siteDir + path.sep) && resolved !== siteDir) {
    return null;
  }

  try {
    const stat = await fs.stat(resolved);
    const finalPath = stat.isDirectory() ? path.join(resolved, "index.html") : resolved;
    const buffer = await fs.readFile(finalPath);
    return { buffer, mimeType: getMimeType(finalPath) };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}
