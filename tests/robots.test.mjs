import assert from "node:assert/strict";
import test from "node:test";
import { publicRobots, privateRobots, searchRobots } from "../lib/robots.js";

const port = Number(process.env.PORT || 3000);
const origin = "http://127.0.0.1:" + port;

async function get(path) {
  const res = await fetch(origin + path, { redirect: "manual" });
  assert.equal(res.status, 200, path);
  return res;
}

async function checkPage(path, expected) {
  const res = await get(path);
  assert.equal(res.headers.get("x-robots-tag"), expected, path + " HTTP header");
  const head = (await res.text()).split("</head>")[0];
  const tags = [...head.matchAll(/<meta name="robots" content="([^"]+)"/g)];
  assert.deepEqual(tags.map(match => match[1]), [expected], path + " HTML metadata");
}

test("every published sitemap page and article inherits the public policy", async t => {
  const xml = await (await get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  assert.ok(paths.includes("/") && paths.includes("/blog"));
  const articles = paths.filter(path => path.startsWith("/blog/"));
  assert.ok(articles.length > 0, "No published articles found in the sitemap");
  for (const path of paths) await checkPage(path, publicRobots);
  t.diagnostic(paths.length + " public pages, including " + articles.length + " articles");
});

test("search results and private pages retain their own policies", async () => {
  await checkPage("/blog?q=React", searchRobots);
  for (const path of ["/login", "/page-generator", "/blog/admin", "/blog/admin/tools",
    "/blog/admin/portfolio", "/blog/admin/inbox"]) {
    await checkPage(path, privateRobots);
  }
});
