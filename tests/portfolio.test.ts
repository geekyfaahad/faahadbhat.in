import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test, after } from "node:test";
import JSZip from "jszip";

// Load the storage modules only after isolating every file write from the real site.
const cwd = process.cwd();
const root = await mkdtemp(path.join(tmpdir(), "portfolio-test-"));
const privateDir = await mkdtemp(path.join(tmpdir(), "private-tools-test-"));
process.env.TOOLS_STORAGE_DIR = path.join(privateDir,"tools");
process.env.TOOLS_BACKUP_DIR = path.join(privateDir,"backups");
process.chdir(root);
after(async () => {
  process.chdir(cwd);
  await rm(privateDir, { recursive: true, force: true });
  await rm(root, { recursive: true, force: true });
});

process.env.TOOLS_ADMIN_USERNAME = "test-owner";
process.env.TOOLS_ADMIN_PASSWORD = randomBytes(20).toString("hex");
process.env.TOOLS_ADMIN_SESSION_SECRET = randomBytes(32).toString("hex");
const auth = await import("../lib/toolsAdminSession");
const content = await import("../lib/content");
const portfolio = await import("../lib/portfolio");
const { createPage } = await import("../lib/siteFiles");
const { limitedEntry } = await import("../lib/zipEntry");
const base = "https://example.test";

test("only a current owner session can open private content", async () => {
  const anonymous = new Request(base);
  assert.equal((await content.adminApi(anonymous, async () => ({}))).status, 401);
  const session = auth.createToolsAdminSession(process.env.TOOLS_ADMIN_USERNAME, process.env.TOOLS_ADMIN_PASSWORD);
  assert.ok(session);
  const headers = { cookie:auth.TOOLS_ADMIN_COOKIE + "=" + session.token, origin:base };
  const active = new Request(base,{headers,method:"POST"});
  const ok = await content.adminApi(active,async()=>({ok:true}));
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get("cache-control")!, /no-store/);
  assert.equal(auth.toolsAdminRequestIsSameOrigin(new Request(base,{headers:{origin:"null"}})),false);
  auth.endAdminSession(active);
  assert.equal(auth.verifyToolsAdminRequest(active),null);
});

test("drafts stay private and rich text is filtered on save",async()=>{
  const {id} = await content.saveArticle({title:"Test draft",content:"<strong>Keep</strong><iframe></iframe>"});
  assert.equal((await content.articles()).some(p=>p.id===id),false);
  await content.saveArticle({published:true},id);
  assert.equal((await content.articles()).find(p=>p.id===id)?.content,"<strong>Keep</strong>");
});

test("parallel edits persist and stale portfolio revisions are rejected",async()=>{
  const initial = await portfolio.readPortfolio();
  const [saved] = await Promise.all([
    portfolio.savePortfolio({...initial,location:"Test location"}),
    content.saveArticle({title:"Concurrent draft",content:"Sample text"}),
  ]);
  const data = await content.readContent();
  assert.equal(data.portfolio?.revision,saved.revision);
  assert.ok(data.posts.some(p=>p.title==="Concurrent draft"));
  await assert.rejects(portfolio.savePortfolio(initial),/another tab/);
});

test("a static site ZIP supports a single enclosing directory and relative assets",async()=>{
  const zip = new JSZip();
  zip.file("example/index.html","<p>Sample</p>");
  zip.file("example/main.css","p { color: black }");
  const bytes = await zip.generateAsync({type:"uint8array"});
  const form = new FormData();
  form.append("file",new Blob([new Uint8Array(bytes)]),"sample.zip");
  form.append("slug","sample-site");
  const page = await createPage(new Request(base,{method:"POST",body:form}));
  assert.deepEqual(page.files.map(p=>p.path),["index.html","main.css"]);
  assert.equal((await limitedEntry(zip.file("example/index.html")!)).toString(),"<p>Sample</p>");
});

test("legacy article URLs and successive slugs resolve to the same article",async()=>{
  const {matches}=await import("../lib/blogUrls");
  const {id}=await content.saveArticle({title:"A stable link",content:"Write once.",published:true});
  await content.saveArticle({slug:"new-title"},id);
  await content.saveArticle({slug:"latest-title"},id);
  const post=(await content.articles()).find(p=>p.id===id)!;
  for(const name of [id,"a-stable-link","new-title","latest-title"]) assert.ok(matches(post,name));
  await assert.rejects(content.saveArticle({title:"A stable link",content:"Collision"}),/unique/);
  await assert.rejects(content.saveArticle({slug:"admin"},id),/unique/);
  await assert.rejects(content.saveArticle({featuredImage:"http://example.org/picture",imageAlt:"Example"},id),/HTTPS/);
});

test("published article migration keeps all IDs, unique metadata and internal destinations",async()=>{
  const {default:seed}=await import("../src/data/publishedPosts.json",{with:{type:"json"}});
  const posts=(await content.articles()).filter(p=>seed.some(s=>s.id===p.id));
  assert.equal(posts.length,11);
  for(const key of ["slug","seoTitle","metaDescription"] as const) {
    assert.equal(new Set(posts.map(p=>p[key])).size,11);
  }
  for(const post of posts) {
    assert.ok(post.focusKeyword && post.content.includes("<h2>"));
    const links = [...post.content.matchAll(/href="\/blog\/([^"]+)"/g)];
    assert.ok(links.length);
    for(const link of links) assert.ok(posts.some(p=>p.slug===link[1]));
  }
});

test("tool snapshots stay outside releases and preserve decryptable archives after deletion", async () => {
  const { readFile, readdir, mkdir, writeFile } = await import("node:fs/promises");
  const storage = await import("../lib/toolsStorage");
  const { unwrapDekWithPassword, decryptWithKey } = await import("../lib/toolsCrypto");
  const { hostDomain, toolsRoot, backupRoot, toolStorageStatus } = await import("../lib/toolPersistence");
  const domain = path.join(root,"domains","example.test");
  for (const folder of ["nodejs","hbuilds/current/nodejs","hbuilds/versions/123/nodejs"]) {
    assert.equal(hostDomain(path.join(domain,folder)),domain);
  }
  const legacy = path.join(root,"data","tools");
  await mkdir(legacy,{recursive:true});
  await writeFile(path.join(legacy,"tools.json"),"[]");
  const key = randomBytes(32);
  await writeFile(path.join(legacy,".cookie-secret"),key);
  assert.deepEqual(await storage.readToolsManifest(),[]);
  assert.deepEqual(await readFile(path.join(toolsRoot,".cookie-secret")),key);
  const password = randomBytes(24).toString("hex");
  const zip = new JSZip().file("example.txt","sample");
  const bytes = await zip.generateAsync({type:"nodebuffer"});
  const tool = await storage.saveToolWithZips({
    slug:"demo", name:"Demo", tags:[], description:"", category:"Tools", version:"1", published:true,
    password, archives:[{fileName:"demo.zip",zipBuffer:bytes}],
  });
  for(let i=0;i<11;i++) await storage.updateToolMetadata("demo",{name:"Demo "+i});
  assert.equal((await toolStorageStatus()).snapshots,10);
  // Simulate a fresh process after losing the primary directory.
  const { rename } = await import("node:fs/promises");
  await rename(toolsRoot, toolsRoot + "-offline");
  delete (globalThis as typeof globalThis & {toolInit?:Promise<void>}).toolInit;
  const [restored] = await storage.readToolsManifest();
  assert.equal(restored.name, "Demo 10");
  const restoredKey = await unwrapDekWithPassword("demo", password, restored.encryption!);
  assert.ok(restoredKey);
  assert.deepEqual(await storage.readToolZipBuffer(restored, storage.getToolArchives(restored)[0], restoredKey), bytes);
  await storage.deleteToolBySlug(tool.slug);
  const snapshots = (await readdir(backupRoot)).sort().reverse();
  assert.equal(snapshots.length,10);
  const previous = path.join(backupRoot,snapshots[1]);
  const [record] = JSON.parse(await readFile(path.join(previous,"tools.json"),"utf8"));
  assert.equal(record.name,"Demo 10");
  const dek = await unwrapDekWithPassword("demo",password,record.encryption);
  assert.ok(dek);
  const folder = path.join(previous,"demo","zips");
  const [file] = await readdir(folder);
  assert.match(file,/\.enc$/);
  assert.deepEqual(decryptWithKey(await readFile(path.join(folder,file)),dek,"demo/demo.zip"),bytes);
  assert.deepEqual((await readdir(previous)).sort(),["demo","tools.json"]);
  assert.deepEqual(await storage.readToolsManifest(),[]);
});

test("only an owner with the current password can change a bundle password in place", async () => {
  const { PATCH } = await import("../app/api/tools/[slug]/route");
  const storage = await import("../lib/toolsStorage");
  const { toolStorageStatus } = await import("../lib/toolPersistence");
  const { unwrapDekWithPassword, sealUnlockCookie, unsealUnlockCookie } = await import("../lib/toolsCrypto");
  const session = auth.createToolsAdminSession(process.env.TOOLS_ADMIN_USERNAME!, process.env.TOOLS_ADMIN_PASSWORD!);
  assert.ok(session);
  const slug = "rotate";
  const password = randomBytes(20).toString("hex");
  const archives = await Promise.all(["one", "two"].map(async name => ({
    fileName: name + ".zip",
    zipBuffer: await new JSZip().file("test.txt", name).generateAsync({ type: "nodebuffer" }),
  })));
  const tool = await storage.saveToolWithZips({
    slug, name: "Rotate", tags: [], description: "", category: "Tools", version: "1", published: true,
    password, archives,
  });
  const original = await unwrapDekWithPassword(slug, password, tool.encryption!);
  assert.ok(original);
  const preview = await sealUnlockCookie(slug, tool.encryption!, original);
  const before = await toolStorageStatus();
  const change = (currentPassword: string, newPassword: string, signedIn = true) =>
    PATCH(new Request(base + "/api/tools/" + slug, {
      method: "PATCH",
      headers: { origin: base, "Content-Type": "application/json",
        cookie: signedIn ? auth.TOOLS_ADMIN_COOKIE + "=" + session.token : "" },
      body: JSON.stringify({ currentPassword, newPassword }),
    }), { params: Promise.resolve({ slug }) });
  const next = " é ";
  assert.equal((await change(password, next, false)).status, 401);
  assert.equal((await change(password, "   ")).status, 400);
  assert.equal((await change("incorrect", next)).status, 403);
  assert.deepEqual(await toolStorageStatus(), before);
  const response = await change(password, next);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).tool.encryption, undefined);
  assert.notEqual((await toolStorageStatus()).lastBackup, before.lastBackup);
  const updated = await storage.getToolBySlug(slug);
  assert.ok(updated?.encryption);
  assert.equal(await unwrapDekWithPassword(slug, password, updated.encryption), null);
  assert.equal(await unsealUnlockCookie(slug, updated.encryption, preview), null);
  const key = await unwrapDekWithPassword(slug, next, updated.encryption);
  assert.ok(key);
  assert.deepEqual(key, original);
  for (const archive of storage.getToolArchives(updated)) {
    const source = archives.find(item => item.fileName === archive.fileName)!;
    assert.deepEqual(await storage.readToolZipBuffer(updated, archive, key), source.zipBuffer);
  }
});
