import { ensureToolStorage, backupTools, toolsRoot as TOOLS_ROOT } from "./toolPersistence";
import { limitedEntry } from "./zipEntry";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import {
  createPasswordProtection,
  decryptWithKey,
  encryptWithKey,
  unwrapDekWithPassword,
  type ToolEncryptionMeta,
} from "./toolsCrypto";

export interface ToolArchive {
  id: string;
  fileName: string;
  safeFileName: string;
  size: number;
  hasWebApp: boolean;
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
  archives?: ToolArchive[];
  encryption?: ToolEncryptionMeta;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

const MANIFEST_PATH = path.join(TOOLS_ROOT, "tools.json");

export const MIME_TYPES: Record<string, string> = {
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

export function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function sanitizeZipFileName(raw: string): string {
  const base = path.win32.basename(raw).replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "");
  if (!base) return "package.zip";
  return base.toLowerCase().endsWith(".zip") ? base : `${base}.zip`;
}

function getToolDir(slug: string): string {
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) throw new Error("Invalid tool slug");
  return path.join(TOOLS_ROOT, slug);
}

function encryptedArchivePath(slug: string, archive: ToolArchive): string {
  const name = createHash("sha256").update(archive.safeFileName).digest("hex");
  return path.join(getToolDir(slug), "zips", `${name}.enc`);
}

function archiveContext(slug: string, archive: ToolArchive): string {
  return `${slug}/${archive.safeFileName}`;
}

export function getToolArchives(tool: ToolRecord): ToolArchive[] {
  if (tool.archives?.length) return tool.archives;
  const safeFileName = sanitizeZipFileName(tool.zipFileName || `${tool.slug}.zip`);
  return [{
    id: safeFileName,
    fileName: tool.zipFileName || safeFileName,
    safeFileName,
    size: tool.zipSize || 0,
    hasWebApp: Boolean(tool.hasWebApp),
  }];
}

function archiveMetadata(tool: ToolRecord) {
  return getToolArchives(tool).map(({ id, fileName, safeFileName, size, hasWebApp }) => ({
    id, fileName, safeFileName, size, hasWebApp,
  }));
}

function toolListingFields(tool: ToolRecord) {
  const { slug, name, description, category, version, tags, zipFileName, zipSize,
    hasWebApp, published, createdAt, updatedAt } = tool;
  return { slug, name, description, category, version, tags, zipFileName, zipSize,
    hasWebApp, published, createdAt, updatedAt };
}

export function getToolMetadata(tool: ToolRecord) {
  return {
    ...toolListingFields(tool),
    archives: archiveMetadata(tool),
    passwordProtected: Boolean(tool.encryption),
  };
}

async function readBufferIfPresent(file: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function readToolsManifest(): Promise<ToolRecord[]> {
  await ensureToolStorage();
  const buffer = await readBufferIfPresent(MANIFEST_PATH);
  if (!buffer) return [];
  const records: unknown = JSON.parse(buffer.toString("utf8"));
  if (!Array.isArray(records)) throw new Error("Invalid tools manifest");
  return records;
}

async function writeToolsManifest(records: ToolRecord[]): Promise<void> {
  await fs.mkdir(TOOLS_ROOT, { recursive: true });
  const temp = `${MANIFEST_PATH}.${randomUUID()}.tmp`;
  try {
    const json = Buffer.from(JSON.stringify(records, null, 2));
    await fs.writeFile(temp, json, { mode: 0o600 });
    await backupTools(json);
    await fs.rename(temp, MANIFEST_PATH);
  } catch (error) {
    await fs.rm(temp, { force: true }).catch(() => undefined);
    throw error;
  }
}

// Route bundles share the same local manifest and serialize its read-modify-write operations.
const toolsProcess = globalThis as typeof globalThis & { toolStorageWrites?: Promise<void> };

function updateManifest<T>(update: (records: ToolRecord[]) => Promise<T>): Promise<T> {
  const pending = (toolsProcess.toolStorageWrites ?? Promise.resolve())
    .then(readToolsManifest)
    .then(update);
  toolsProcess.toolStorageWrites = pending.then(() => undefined, () => undefined);
  return pending;
}

export async function getToolBySlug(slug: string): Promise<ToolRecord | null> {
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) return null;
  return (await readToolsManifest()).find((tool) => tool.slug === slug) ?? null;
}

export async function readZipEntries(zipBuffer: Buffer) {
  const zip = await JSZip.loadAsync(zipBuffer);
  const entries = [];
  for (const entry of Object.values(zip.files)) {
    if (entry.dir) continue;
    const name = (entry.unsafeOriginalName ?? entry.name).replace(/\\/g, "/");
    const parts = name.split("/").filter(Boolean);
    if (!parts.length || parts.some((part) => part.startsWith(".") || part === "__MACOSX")) {
      continue;
    }
    entries.push({ name: parts.join("/"), entry });
  }
  const roots = new Set(entries.map(({ name }) => name.split("/")[0]));
  if (roots.size === 1 && entries.every(({ name }) => name.includes("/"))) {
    for (const entry of entries) entry.name = entry.name.slice(entry.name.indexOf("/") + 1);
  }
  return entries;
}

function findEntryPage(entries: Awaited<ReturnType<typeof readZipEntries>>) {
  return entries.find(({ name }) => name.toLowerCase() === "index.html")
    ?? entries.find(({ name }) => name.toLowerCase() === "index.htm");
}

function summarizeArchives(archives: ToolArchive[]) {
  return {
    archives,
    zipFileName: archives[0].fileName,
    zipSize: archives.reduce((size, archive) => size + archive.size, 0),
    hasWebApp: archives.some((archive) => archive.hasWebApp),
  };
}

export interface SaveToolArchiveInput {
  fileName: string;
  zipBuffer: Buffer;
}

async function prepareArchives(inputs: SaveToolArchiveInput[], existing: ToolArchive[]) {
  if (!inputs.length) throw new Error("At least one .zip archive is required.");
  const used = new Set(existing.map((archive) => archive.safeFileName.toLowerCase()));
  const prepared = [];
  for (const { fileName, zipBuffer } of inputs) {
    const entries = await readZipEntries(zipBuffer).catch(() => { throw new ToolAccessError('Cannot open the ZIP file.', 400); });
    if (!entries.length) throw new ToolAccessError("ZIP archive contains no usable files.", 400);
    const base = sanitizeZipFileName(fileName);
    let safeFileName = base;
    for (let suffix = 2; used.has(safeFileName.toLowerCase()); suffix += 1) {
      safeFileName = `${base.slice(0, -4)}-${suffix}.zip`;
    }
    used.add(safeFileName.toLowerCase());
    const archive: ToolArchive = {
      id: safeFileName,
      fileName,
      safeFileName,
      size: zipBuffer.byteLength,
      hasWebApp: Boolean(findEntryPage(entries)),
    };
    prepared.push({ archive, zipBuffer });
  }
  return prepared;
}

async function saveEncryptedArchives(
  records: ToolRecord[],
  tool: ToolRecord,
  prepared: Array<{ archive: ToolArchive; zipBuffer: Buffer }>,
  dek: Buffer
): Promise<ToolRecord> {
  const slug = tool.slug;
  const folder = path.join(getToolDir(slug), "zips");
  await fs.mkdir(folder, { recursive: true });
  const written: string[] = [];
  try {
    for (const { archive, zipBuffer } of prepared) {
      const destination = encryptedArchivePath(slug, archive);
      written.push(destination);
      await fs.writeFile(destination, encryptWithKey(zipBuffer, dek, archiveContext(slug, archive)), {
        mode: 0o600,
      });
    }
    await writeToolsManifest(records);
    return tool;
  } catch (error) {
    await Promise.allSettled(written.map((file) => fs.rm(file, { force: true })));
    throw error;
  }
}

interface SaveMultiZipToolInput {
  slug: string;
  name: string;
  description: string;
  category: string;
  version: string;
  tags: string[];
  published: boolean;
  password: string;
  archives: SaveToolArchiveInput[];
}

export function saveToolWithZips(input: SaveMultiZipToolInput): Promise<ToolRecord> {
  return updateManifest(async (records) => {
    const { slug, name, description, category, version, tags, published, password } = input;
    getToolDir(slug);
    if (records.some((tool) => tool.slug === slug)) {
      throw new ToolAccessError("A tool with this URL already exists.", 409);
    }
    const prepared = await prepareArchives(input.archives, []);
    const { dek, encryption } = await createPasswordProtection(slug, password);
    const now = new Date().toISOString();
    const tool: ToolRecord = {
      slug, name, description, category, version, tags, published, encryption,
      ...summarizeArchives(prepared.map(({ archive }) => archive)),
      createdAt: now,
      updatedAt: now,
    };
    return saveEncryptedArchives([tool, ...records], tool, prepared, dek);
  });
}

export class ToolAccessError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function addArchivesToTool(
  slug: string,
  inputs: SaveToolArchiveInput[],
  password: unknown
): Promise<ToolRecord | null> {
  return updateManifest(async (records) => {
    const index = records.findIndex((tool) => tool.slug === slug);
    if (index === -1) return null;
    const tool = records[index];
    if (!tool.encryption) throw new ToolAccessError("Set a tool password first.", 423);
    const dek = await unwrapDekWithPassword(slug, password, tool.encryption);
    if (!dek) throw new ToolAccessError("Incorrect tool password.", 401);
    const existing = getToolArchives(tool);
    const prepared = await prepareArchives(inputs, existing);
    const updated = {
      ...tool,
      ...summarizeArchives([...existing, ...prepared.map(({ archive }) => archive)]),
      updatedAt: new Date().toISOString(),
    };
    records[index] = updated;
    return saveEncryptedArchives(records, updated, prepared, dek);
  });
}

function legacyArchivePath(tool: ToolRecord, archive: ToolArchive): string {
  if (!/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(archive.safeFileName)) {
    throw new ToolAccessError("Invalid legacy archive name.", 409);
  }
  return path.join(getToolDir(tool.slug), "zips", archive.safeFileName);
}

// Rewrap the existing archive key. The ZIP ciphertext and download URLs stay unchanged.
export function changeToolPassword(slug: string, currentPassword: string, newPassword: string) {
  return updateManifest(async (records) => {
    const tool = records.find((record) => record.slug === slug);
    if (!tool) return null;
    if (!tool.encryption) throw new ToolAccessError("Set a ZIP password first.", 409);
    const dek = await unwrapDekWithPassword(slug, currentPassword, tool.encryption);
    if (!dek) throw new ToolAccessError("The current tool password is incorrect.", 403);
    const { encryption } = await createPasswordProtection(slug, newPassword, dek);
    tool.encryption = encryption;
    tool.updatedAt = new Date().toISOString();
    await writeToolsManifest(records);
    return tool;
  });
}

export function protectExistingTool(slug: string, password: string): Promise<ToolRecord | null> {
  return updateManifest(async (records) => {
    const index = records.findIndex((tool) => tool.slug === slug);
    if (index === -1) return null;
    const tool = records[index];
    const archives = archiveMetadata(tool);
    const folder = getToolDir(slug);
    const legacyPackage = path.join(folder, "package.zip");
    let updated = tool;
    if (tool.encryption) {
      if (!(await unwrapDekWithPassword(slug, password, tool.encryption))) {
        throw new ToolAccessError("This tool already has a password.", 409);
      }
    } else {
      const prepared = [];
      for (const [position, archive] of archives.entries()) {
        const stored = await readBufferIfPresent(legacyArchivePath(tool, archive));
        const zipBuffer = stored ?? (position === 0 ? await readBufferIfPresent(legacyPackage) : null);
        if (!zipBuffer) throw new ToolAccessError(`Archive missing: ${archive.fileName}`, 409);
        const entries = await readZipEntries(zipBuffer);
        archive.hasWebApp = Boolean(findEntryPage(entries));
        prepared.push({ archive, zipBuffer });
      }
      const { dek, encryption } = await createPasswordProtection(slug, password);
      updated = {
        ...toolListingFields(tool),
        ...summarizeArchives(archives),
        encryption,
        updatedAt: new Date().toISOString(),
      };
      records[index] = updated;
      await saveEncryptedArchives(records, updated, prepared, dek);
    }
    await Promise.all([
      ...archives.map((archive) => fs.rm(legacyArchivePath(tool, archive), { force: true })),
      fs.rm(legacyPackage, { force: true }),
      fs.rm(path.join(folder, "site"), { recursive: true, force: true }),
      // Older manifest writes staged the original package contents in this file.
      fs.rm(`${MANIFEST_PATH}.tmp`, { force: true }),
    ]);
    return updated;
  });
}

export function removeArchiveFromTool(
  slug: string,
  archiveIdentifier: string
): Promise<ToolRecord | null> {
  return updateManifest(async (records) => {
    const index = records.findIndex((tool) => tool.slug === slug);
    if (index === -1) return null;
    const tool = records[index];
    if (!tool.encryption) throw new ToolAccessError("Set a tool password first.", 423);
    const archives = getToolArchives(tool);
    const target = archives.find((archive) => archive.safeFileName === archiveIdentifier || archive.id === archiveIdentifier);
    if (!target) return tool;
    if (archives.length === 1) {
      throw new ToolAccessError("A tool must keep at least one .zip archive. Delete the tool instead.", 400);
    }
    const updated = {
      ...tool,
      ...summarizeArchives(archives.filter((archive) => archive !== target)),
      updatedAt: new Date().toISOString(),
    };
    records[index] = updated;
    await writeToolsManifest(records);
    await fs.rm(encryptedArchivePath(slug, target), { force: true });
    return updated;
  });
}

type ToolMetadataUpdates = Partial<Pick<ToolRecord,
  "name" | "description" | "category" | "version" | "tags" | "published"
>>;

export function updateToolMetadata(slug: string, updates: ToolMetadataUpdates): Promise<ToolRecord | null> {
  return updateManifest(async (records) => {
    const index = records.findIndex((tool) => tool.slug === slug);
    if (index === -1) return null;
    const updated = { ...records[index], ...updates, updatedAt: new Date().toISOString() };
    records[index] = updated;
    await writeToolsManifest(records);
    return updated;
  });
}

export function deleteToolBySlug(slug: string): Promise<boolean> {
  return updateManifest(async (records) => {
    if (!records.some((tool) => tool.slug === slug)) return false;
    await writeToolsManifest(records.filter((tool) => tool.slug !== slug));
    await fs.rm(getToolDir(slug), { recursive: true, force: true });
    return true;
  });
}

export async function readToolZipBuffer(
  tool: ToolRecord,
  archive: ToolArchive,
  dek: Buffer
): Promise<Buffer | null> {
  if (!tool.encryption) return null;
  const encrypted = await readBufferIfPresent(encryptedArchivePath(tool.slug, archive));
  return encrypted && decryptWithKey(encrypted, dek, archiveContext(tool.slug, archive));
}

export async function buildBundleZipBuffer(tool: ToolRecord, dek: Buffer): Promise<Buffer | null> {
  const bundle = new JSZip();
  for (const archive of getToolArchives(tool)) {
    const buffer = await readToolZipBuffer(tool, archive, dek);
    if (!buffer) return null;
    bundle.file(archive.safeFileName, buffer);
  }
  return bundle.generateAsync({ type: "nodebuffer" });
}

export async function readToolSiteAsset(tool: ToolRecord, segments: string[], dek: Buffer) {
  if (segments.some((segment) => !segment || segment.startsWith(".") || /[/\\]/.test(segment))) {
    return null;
  }
  const archive = getToolArchives(tool).find((candidate) => candidate.hasWebApp);
  if (!archive) return null;
  const zip = await readToolZipBuffer(tool, archive, dek);
  if (!zip) return null;
  const entries = await readZipEntries(zip);
  const target = segments.join("/");
  const match = target
    ? entries.find(({ name }) => name === target || name === `${target}/index.html`)
    : findEntryPage(entries);
  if (!match) return null;
  const ext = path.extname(match.name).slice(1).toLowerCase();
  const mimeType = Object.hasOwn(MIME_TYPES, ext) ? MIME_TYPES[ext] : "application/octet-stream";
  return { buffer: await limitedEntry(match.entry), mimeType };
}

export async function parseZipFilesFromFormData(formData: FormData): Promise<SaveToolArchiveInput[]> {
  const candidates = [...formData.getAll("files"), formData.get("file")];
  const uploaded: SaveToolArchiveInput[] = [];
  for (const item of candidates) {
    if (!(item instanceof File) || item.size === 0) continue;
    if (!item.name.toLowerCase().endsWith(".zip")) {
      throw new ToolAccessError("Select a ZIP file.", 400);
    }
    uploaded.push({
      fileName: item.name,
      zipBuffer: Buffer.from(await item.arrayBuffer()),
    });
  }
  return uploaded;
}
