import fs from "node:fs/promises";
import path from "node:path";
import { homedir } from "node:os";
import { createHash, randomUUID } from "node:crypto";
import type { ToolRecord } from "./toolsStorage";

// Hostinger can run either through hbuilds/current or its resolved versions/<id> path.
export function hostDomain(cwd: string) {
  const parts = cwd.split(path.sep);
  const index = parts.lastIndexOf("domains");
  if (index < 0 || !parts[index+1] || !["hbuilds","nodejs","public_html"].includes(parts[index+2])) return;
  return parts.slice(0,index+2).join(path.sep);
}

const domain = hostDomain(process.cwd());
function directory(value:string | undefined, fallback:string) {
  const dir = value || fallback;
  if (!path.isAbsolute(dir)) throw new Error("Use absolute paths for tool storage.");
  const dest = path.resolve(dir);
  if (dest === path.parse(dest).root || inside(process.cwd(),dest) || inside(dest,process.cwd()) ||
      dest.split(path.sep).some(p=>["public_html","hbuilds"].includes(p))) {
    throw new Error("Keep private tool data outside the application and web root.");
  }
  return dest;
}

function inside(parent:string, child:string) {
  const rel = path.relative(parent,child);
  return !path.isAbsolute(rel) && rel !== ".." && !rel.startsWith(".."+path.sep);
}

const base = domain ? path.join(domain,"faahad-storage") : path.join(homedir(),".faahadbhat");
export const toolsRoot = directory(process.env.TOOLS_STORAGE_DIR,path.join(base,"tools"));
export const backupRoot = directory(process.env.TOOLS_BACKUP_DIR,path.join(path.dirname(toolsRoot),"tool-backups"));
if (inside(toolsRoot,backupRoot) || inside(backupRoot,toolsRoot)) throw new Error("Separate tool storage and backup directories.");
const manifest = "tools.json";
const snapshotPattern = /^snapshot-\d{13}-[a-f0-9]{64}$/;
const privateDir = { recursive:true, mode:0o700 };

async function exists(file:string) {
  try { await fs.access(file); return true; }
  catch(error) { if ((error as NodeJS.ErrnoException).code!=="ENOENT") throw error; return false; }
}

async function snapshots() {
  if (!await exists(backupRoot)) return [];
  return (await fs.readdir(backupRoot)).filter(name=>snapshotPattern.test(name)).sort().reverse();
}

export async function toolStorageStatus() {
  const history = await snapshots();
  return {
    location: process.env.TOOLS_STORAGE_DIR ? "custom" : domain ? "hostinger-domain" : "account-home",
    snapshots: history.length,
    lastBackup: history[0] ? new Date(Number(history[0].split("-")[1])).toISOString() : null,
  };
}

async function copyFile(source:string, dest:string) {
  if (!(await fs.lstat(source)).isFile()) throw new Error("Expected a regular archive file.");
  await fs.mkdir(path.dirname(dest),privateDir);
  await fs.copyFile(source,dest,fs.constants.COPYFILE_EXCL | fs.constants.COPYFILE_FICLONE);
  await fs.chmod(dest,0o600);
}

// A snapshot only includes committed archives. Never copy a live upload, cookie key or temporary file.
async function copyRecords(from:string, dest:string, json:Buffer) {
  const records:ToolRecord[]=JSON.parse(json.toString());
  if (!Array.isArray(records)) throw new Error("Invalid tool manifest.");
  await fs.mkdir(dest,{mode:0o700});
  for (const tool of records) {
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(tool.slug)) throw new Error("Invalid tool folder.");
    const files = tool.archives?.length ? tool.archives : [{safeFileName:tool.zipFileName}];
    for (const file of files) {
      const name = file.safeFileName;
      let relative:string;
      if (tool.encryption) {
        relative = path.join(tool.slug,"zips",createHash("sha256").update(name).digest("hex")+".enc");
      } else {
        if (!/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(name)) throw new Error("Invalid legacy file.");
        relative = path.join(tool.slug,"zips",name);
        if (files.length===1 && !await exists(path.join(from,relative))) relative=path.join(tool.slug,"package.zip");
      }
      await copyFile(path.join(from,relative),path.join(dest,relative));
    }
  }
  await fs.writeFile(path.join(dest,manifest),json,{flag:"wx",mode:0o600});
}

export async function backupTools(json:Buffer) {
  await fs.mkdir(backupRoot,privateDir);
  const digest=createHash("sha256").update(json).digest("hex");
  const previous = await snapshots();
  if (previous[0]?.endsWith("-"+digest)) return;
  const temp=path.join(backupRoot,".pending-"+randomUUID());
  try {
    await copyRecords(toolsRoot,temp,json);
    const sequence = Math.max(Date.now(), Number(previous[0]?.split("-")[1] ?? 0)+1);
    await fs.rename(temp,path.join(backupRoot,"snapshot-"+sequence+"-"+digest));
  } catch(error) {
    await fs.rm(temp,{recursive:true,force:true}).catch(()=>{});
    throw error;
  }
  for (const old of previous.slice(9)) {
    await fs.rm(path.join(backupRoot,old),{recursive:true,force:true}).catch(()=>console.warn("Could not prune an old tool backup."));
  }
}

async function initialize() {
  const current=path.join(toolsRoot,manifest);
  if (await exists(current)) {
    await backupTools(await fs.readFile(current));
    return;
  }
  const last=(await snapshots())[0];
  const legacy=path.resolve("data","tools");
  const source=last ? path.join(backupRoot,last) : legacy;
  if (await exists(toolsRoot) && (await fs.readdir(toolsRoot)).length) {
    throw new Error("Tool directory has files but no manifest. Check storage before restoring.");
  }
  await fs.mkdir(path.dirname(toolsRoot),privateDir);
  if (!last && !await exists(path.join(source,manifest))) {
    await fs.mkdir(toolsRoot,privateDir);
    await fs.writeFile(current,"[]",{flag:"wx",mode:0o600});
    return;
  }
  const json=await fs.readFile(path.join(source,manifest));
  if (last && !last.endsWith(createHash("sha256").update(json).digest("hex"))) throw new Error("Backup manifest checksum mismatch.");
  const temp=toolsRoot+".import-"+randomUUID();
  try {
    await copyRecords(source,temp,json);
    if (!last) {
      const key=path.join(source,".cookie-secret");
      if (await exists(key)) await copyFile(key,path.join(temp,".cookie-secret"));
      const uploads=path.join(source,".uploads");
      if (await exists(uploads)) await fs.cp(uploads,path.join(temp,".uploads"),{recursive:true});
    }
    if (await exists(toolsRoot)) await fs.rmdir(toolsRoot);
    await fs.rename(temp,toolsRoot);
  } catch(error) {
    await fs.rm(temp,{recursive:true,force:true}).catch(()=>{});
    throw error;
  }
  await backupTools(json);
}

const state=globalThis as typeof globalThis & { toolInit?:Promise<void> };
export function ensureToolStorage() {
  return state.toolInit ??= initialize().catch(error=>{
    state.toolInit=undefined;
    throw error;
  });
}
