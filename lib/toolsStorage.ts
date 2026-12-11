import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";

export interface ToolArchive {
  id: string;
  fileName: string;
  safeFileName: string;
  size: number;
  hasWebApp: boolean;
  entryFile: string | null;
  files: string[];
}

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
  archives?: ToolArchive[];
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

export function sanitizeZipFileName(raw: string, fallback = "package.zip"): string {
  const base = path.basename(raw || fallback).replace(/[^a-zA-Z0-9._-]/g, "_");
  const withExt = base.toLowerCase().endsWith(".zip") ? base : `${base}.zip`;
  return withExt.replace(/^\.+/, "") || fallback;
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

export function getToolArchives(tool: ToolRecord): ToolArchive[] {
  if (Array.isArray(tool.archives) && tool.archives.length > 0) {
    return tool.archives;
  }
  const safeName = sanitizeZipFileName(tool.zipFileName || `${tool.slug}.zip`);
  return [
    {
      id: safeName,
      fileName: tool.zipFileName || safeName,
      safeFileName: safeName,
      size: tool.zipSize || 0,
      hasWebApp: Boolean(tool.hasWebApp),
      entryFile: tool.entryFile || null,
      files: tool.files || [],
    },
  ];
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

function makeUniqueSafeFileName(rawName: string, usedNames: Set<string>): string {
  const baseSafe = sanitizeZipFileName(rawName);
  if (!usedNames.has(baseSafe)) {
    usedNames.add(baseSafe);
    return baseSafe;
  }
  const stem = baseSafe.replace(/\.zip$/i, "");
  let n = 2;
  while (usedNames.has(`${stem}-${n}.zip`)) {
    n += 1;
  }
  const unique = `${stem}-${n}.zip`;
  usedNames.add(unique);
  return unique;
}

async function writeArchiveAndMaybeExtractSite(
  toolDir: string,
  safeFileName: string,
  fileName: string,
  zipBuffer: Buffer,
  extractSiteIfEntryFound: boolean
): Promise<{ archive: ToolArchive; extractedSite: boolean }> {
  const zipsDir = path.join(toolDir, "zips");
  const siteDir = path.join(toolDir, "site");
  await fs.mkdir(zipsDir, { recursive: true });

  const extracted = await extractZipEntries(zipBuffer);
  const filePaths = extracted.map((f) => f.relPath).sort();
  const entryFile =
    filePaths.find((f) => f.toLowerCase() === "index.html") ||
    filePaths.find((f) => f.toLowerCase() === "index.htm") ||
    null;

  const zipDest = path.resolve(zipsDir, safeFileName);
  if (!zipDest.startsWith(zipsDir + path.sep)) {
    throw new Error(`Unsafe archive file name: ${safeFileName}`);
  }
  await fs.writeFile(zipDest, zipBuffer);

  let extractedSite = false;
  if (extractSiteIfEntryFound && entryFile) {
    await fs.rm(siteDir, { recursive: true, force: true });
    await fs.mkdir(siteDir, { recursive: true });
    for (const file of extracted) {
      const dest = path.resolve(siteDir, file.relPath);
      if (!dest.startsWith(siteDir + path.sep)) {
        throw new Error(`Unsafe file path inside zip: ${file.relPath}`);
      }
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, file.buffer);
    }
    extractedSite = true;
  }

  return {
    archive: {
      id: safeFileName,
      fileName: fileName || safeFileName,
      safeFileName,
      size: zipBuffer.byteLength,
      hasWebApp: Boolean(entryFile),
      entryFile,
      files: filePaths,
    },
    extractedSite,
  };
}

function summarizeArchives(archives: ToolArchive[]) {
  const primary = archives[0];
  const webArchive = archives.find((a) => a.hasWebApp) || null;
  const totalSize = archives.reduce((sum, a) => sum + a.size, 0);
  const allFiles = archives.flatMap((a) =>
    archives.length > 1 ? a.files.map((f) => `${a.safeFileName}/${f}`) : a.files
  );
  return {
    zipFileName: primary?.fileName || "",
    zipSize: totalSize,
    hasWebApp: Boolean(webArchive),
    entryFile: webArchive?.entryFile || null,
    files: allFiles,
  };
}

export interface SaveToolArchiveInput {
  fileName: string;
  zipBuffer: Buffer;
}

export interface SaveMultiZipToolInput {
  slug: string;
  name: string;
  description: string;
  category: string;
  version: string;
  tags: string[];
  published: boolean;
  archives: SaveToolArchiveInput[];
}

export async function saveToolWithZips(input: SaveMultiZipToolInput): Promise<ToolRecord> {
  const slug = assertValidSlug(input.slug);
  if (!input.archives || input.archives.length === 0) {
    throw new Error("At least one .zip archive is required.");
  }

  const records = await readToolsManifest();
  if (records.some((r) => r.slug === slug)) {
    throw new Error(`A tool with slug "${slug}" already exists.`);
  }

  const toolDir = getToolDir(slug);
  const usedNames = new Set<string>();
  const savedArchives: ToolArchive[] = [];
  let hasExtractedSite = false;

  try {
    await fs.mkdir(toolDir, { recursive: true });

    for (const item of input.archives) {
      const safeFileName = makeUniqueSafeFileName(item.fileName, usedNames);
      const { archive, extractedSite } = await writeArchiveAndMaybeExtractSite(
        toolDir,
        safeFileName,
        item.fileName,
        item.zipBuffer,
        !hasExtractedSite
      );
      if (extractedSite) hasExtractedSite = true;
      savedArchives.push(archive);
    }

    const summary = summarizeArchives(savedArchives);
    const now = new Date().toISOString();
    const record: ToolRecord = {
      slug,
      name: input.name.trim() || slug,
      description: input.description.trim(),
      category: input.category.trim() || "Utility",
      version: input.version.trim() || "1.0.0",
      tags: input.tags,
      ...summary,
      archives: savedArchives,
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
  return saveToolWithZips({
    slug: input.slug,
    name: input.name,
    description: input.description,
    category: input.category,
    version: input.version,
    tags: input.tags,
    published: input.published,
    archives: [{ fileName: input.zipFileName, zipBuffer: input.zipBuffer }],
  });
}

export async function addArchivesToTool(
  slug: string,
  newArchives: SaveToolArchiveInput[]
): Promise<ToolRecord | null> {
  const clean = assertValidSlug(slug);
  if (!newArchives.length) {
    throw new Error("At least one .zip archive is required.");
  }

  const records = await readToolsManifest();
  const idx = records.findIndex((r) => r.slug === clean);
  if (idx === -1) return null;

  const tool = records[idx];
  const toolDir = getToolDir(clean);
  const existingArchives = [...getToolArchives(tool)];

  // Migrate legacy root package.zip into zips/ if needed before adding more archives
  const legacyZipPath = path.join(toolDir, "package.zip");
  const zipsDir = path.join(toolDir, "zips");
  try {
    await fs.access(legacyZipPath);
    await fs.mkdir(zipsDir, { recursive: true });
    const legacySafe = existingArchives[0]?.safeFileName || "package.zip";
    await fs.rename(legacyZipPath, path.join(zipsDir, legacySafe));
  } catch {
    // Already using zips/
  }

  const usedNames = new Set(existingArchives.map((a) => a.safeFileName));
  let hasWebAppAlready = existingArchives.some((a) => a.hasWebApp);

  for (const item of newArchives) {
    const safeFileName = makeUniqueSafeFileName(item.fileName, usedNames);
    const { archive, extractedSite } = await writeArchiveAndMaybeExtractSite(
      toolDir,
      safeFileName,
      item.fileName,
      item.zipBuffer,
      !hasWebAppAlready
    );
    if (extractedSite) hasWebAppAlready = true;
    existingArchives.push(archive);
  }

  const summary = summarizeArchives(existingArchives);
  const updatedRecord: ToolRecord = {
    ...tool,
    ...summary,
    archives: existingArchives,
    updatedAt: new Date().toISOString(),
  };

  records[idx] = updatedRecord;
  await writeToolsManifest(records);
  return updatedRecord;
}

export async function removeArchiveFromTool(
  slug: string,
  archiveIdentifier: string
): Promise<ToolRecord | null> {
  const clean = assertValidSlug(slug);
  const records = await readToolsManifest();
  const idx = records.findIndex((r) => r.slug === clean);
  if (idx === -1) return null;

  const tool = records[idx];
  const existing = getToolArchives(tool);
  const target = existing.find(
    (a) => a.safeFileName === archiveIdentifier || a.id === archiveIdentifier
  );
  if (!target) return tool;

  const remaining = existing.filter((a) => a.safeFileName !== target.safeFileName);
  if (remaining.length === 0) {
    throw new Error("A tool must keep at least one .zip archive. Delete the tool instead.");
  }

  const toolDir = getToolDir(clean);
  const targetZip = path.resolve(toolDir, "zips", target.safeFileName);
  await fs.rm(targetZip, { force: true }).catch(() => undefined);

  // If the deleted archive was powering site/, re-extract from the next web archive if one exists
  if (target.hasWebApp) {
    const siteDir = path.join(toolDir, "site");
    await fs.rm(siteDir, { recursive: true, force: true }).catch(() => undefined);
    const nextWeb = remaining.find((a) => a.hasWebApp);
    if (nextWeb) {
      const nextBuf = await readToolZipBuffer(clean, nextWeb.safeFileName);
      if (nextBuf) {
        await writeArchiveAndMaybeExtractSite(
          toolDir,
          nextWeb.safeFileName,
          nextWeb.fileName,
          nextBuf,
          true
        );
      }
    }
  }

  const summary = summarizeArchives(remaining);
  const updatedRecord: ToolRecord = {
    ...tool,
    ...summary,
    archives: remaining,
    updatedAt: new Date().toISOString(),
  };

  records[idx] = updatedRecord;
  await writeToolsManifest(records);
  return updatedRecord;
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

export async function readToolZipBuffer(
  slug: string,
  safeFileName?: string
): Promise<Buffer | null> {
  const toolDir = getToolDir(slug);
  if (safeFileName) {
    const cleanFile = path.basename(safeFileName);
    const zipPath = path.resolve(toolDir, "zips", cleanFile);
    if (zipPath.startsWith(path.join(toolDir, "zips") + path.sep)) {
      try {
        return await fs.readFile(zipPath);
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      }
    }
  }

  // Fallback for legacy single-archive tool stored at package.zip
  const legacyPath = path.join(toolDir, "package.zip");
  try {
    return await fs.readFile(legacyPath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

export async function buildBundleZipBuffer(tool: ToolRecord): Promise<Buffer | null> {
  const archives = getToolArchives(tool);
  if (archives.length === 0) return null;

  const bundle = new JSZip();
  for (const arc of archives) {
    const buf = await readToolZipBuffer(tool.slug, arc.safeFileName);
    if (buf) {
      bundle.file(arc.safeFileName, buf);
    }
  }
  return bundle.generateAsync({ type: "nodebuffer" });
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

export async function parseZipFilesFromFormData(
  formData: FormData
): Promise<SaveToolArchiveInput[]> {
  const candidates = [...formData.getAll("files"), formData.get("file")];
  const uploaded: SaveToolArchiveInput[] = [];

  for (const item of candidates) {
    if (!(item instanceof File) || item.size === 0) continue;
    if (!item.name.toLowerCase().endsWith(".zip")) {
      throw new Error(`"${item.name}" is not a .zip file.`);
    }
    const arrayBuffer = await item.arrayBuffer();
    uploaded.push({
      fileName: item.name,
      zipBuffer: Buffer.from(arrayBuffer),
    });
  }

  return uploaded;
}
