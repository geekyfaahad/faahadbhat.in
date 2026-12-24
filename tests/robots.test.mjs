import assert from "node:assert/strict";
import test from "node:test";
import { publicRobots, privateRobots, searchRobots } from "../lib/robots.js";

const port = Number(process.env.PORT || 3000);
const origin = process.env.TEST_LIVE_SITE === "1" ? "https://faahadbhat.com" : "http://127.0.0.1:" + port;

async function get(path) {
  const res = await fetch(origin + path, { redirect: "manual" });
  assert.equal(res.status, 200, path);
  return res;
}

async function checkPage(path, expected) {
  const res = await get(path);
  assert.equal(res.headers.get("x-robots-tag"), expected, path + " HTTP header");
  const html = await res.text();
  const head = html.split("</head>")[0];
  const tags = [...head.matchAll(/<meta name="robots" content="([^"]+)"/g)];
  assert.deepEqual(tags.map(match => match[1]), [expected], path + " HTML metadata");
  return html;
}

test("every published sitemap page and article inherits the public policy", async t => {
  const xml = await (await get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  assert.ok(paths.includes("/") && paths.includes("/blog"));
  const articles = paths.filter(path => path.startsWith("/blog/"));
  assert.ok(articles.length > 0, "No published articles found in the sitemap");
  const topics = new Set();
  for (const path of paths) {
    const html = await checkPage(path, publicRobots);
    assert.doesNotMatch(html, /<a\b[^>]*href="(?:https?:\/\/[^/"]+)?\/blog\?q=/, path + " links to a search result");
    if (path === "/blog") {
      for (const article of articles) assert.ok(html.includes('href="' + article + '"'), article + " missing from the blog");
    }
    if (path.startsWith("/blog/")) {
      const form = html.match(/<form\b[^>]*aria-label="Search articles by topic"[^>]*>[\s\S]*?<\/form>/)?.[0] ?? "";
      if (!form) continue;
      assert.match(form, /action="\/blog"/, path);
      assert.match(form, /method="get"/i, path);
      const buttons = [...form.matchAll(/<button\b(?=[^>]*\bname="q")[^>]*\bvalue="([^"]+)"/g)].map(m => m[1]);
      assert.ok(buttons.length, path + " topic search buttons");
      for (const topic of buttons) topics.add(topic);
    }
  }
  assert.ok(topics.size, "No topic search buttons found");
  t.diagnostic(paths.length + " public pages, including " + articles.length + " articles and " + topics.size + " topics");
});

test("search results and private pages retain their own policies", async () => {
  for (const topic of ["React", "API design"]) {
    const html = await checkPage("/blog?" + new URLSearchParams({q: topic}), searchRobots);
    assert.match(html, /<link rel="canonical" href="https?:\/\/[^/"]+\/blog"/);
    assert.match(html, /<a\b[^>]*href="\/blog\/[^"]+"/);
  }
  for (const path of ["/login", "/page-generator", "/blog/admin", "/blog/admin/tools",
    "/blog/admin/portfolio", "/blog/admin/inbox"]) {
    await checkPage(path, privateRobots);
  }
});

test("portfolio pages have unique metadata, useful content and linked downloads", async t => {
  const xml = await (await get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  const titles = new Set();
  const descriptions = new Set();
  const directory = await (await get("/tools")).text();
  for (const path of paths.filter(url => /^\/(about|contact|work|tools)?(\/.*)?$/.test(url))) {
    const html = path === "/tools" ? directory : await (await get(path)).text();
    const head = html.split("</head>")[0];
    const title = head.match(/<title>(.*?)<\/title>/)?.[1] ?? "";
    const description = head.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? "";
    assert.ok(title && title.replaceAll("&amp;", "&").length <= 60, path + " title");
    assert.ok(description.length >= 70, path + " description");
    assert.ok(!titles.has(title), path + " repeats title " + title);
    assert.ok(!descriptions.has(description), path + " repeats description " + description);
    titles.add(title);
    descriptions.add(description);
    if (path.startsWith("/tools/")) assert.ok(directory.includes('href="' + path + '"'), path + " needs a link");
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]?.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,"") ?? "";
    let level = 0;
    for (const [, heading] of main.matchAll(/<h([1-6])\b/g)) {
      assert.ok(+heading <= level + 1, path + " heading skip to h" + heading);
      level = +heading;
    }
    const words = main.replace(/<[^>]*>/g, " ").trim().split(/\s+/).length;
    t.diagnostic(path + " • " + words + " main words, " + description.length + " description characters");
    assert.ok(words >= 200, path + " short main text");
  }
});

test("homepage answers and public discovery files are available without JavaScript", async t => {
  const html = await (await get("/")).text();
  const [head] = html.split("</head>");
  assert.match(head, /<link rel="sitemap"[^>]*href="\/sitemap.xml"/);
  assert.match(await (await get("/robots.txt")).text(), /Sitemap: .*\/sitemap.xml/);
  assert.match(await (await get("/llms.txt")).text(), /Faahad Bhat/);
  const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
  const faq = data.find(item => item["@type"] === "FAQPage");
  assert.ok(URL.canParse(data.find(item => item["@type"] === "Person").worksFor.url));
  assert.match(data.find(item => item["@type"] === "WebSite").potentialAction.target.urlTemplate, /\/blog\?q=/);
  const body = html.split("</head>")[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  assert.equal((body.match(/<h1\b/g) || []).length, 1);
  const search = body.match(/<form\b[^>]*toolname="siteSearch"[^>]*>/)?.[0] ?? "";
  assert.match(search, /action="\/blog"/);
  assert.ok(faq.mainEntity.length >= 3);
  for (const question of faq.mainEntity) {
    const length = question.acceptedAnswer.text.trim().split(/\s+/).length;
    assert.ok(length >= 40 && length <= 50, question.name + " has " + length + " words");
    assert.ok(body.includes('id="' + new URL(question.url).hash.slice(1) + '"'));
    assert.ok(body.includes(question.name + '</h3><p class="home-answer">' + question.acceptedAnswer.text + '</p>'));
  }
  const articles = data.filter(item => item["@type"] === "Article");
  assert.equal(articles.length, (body.match(/<time\b/g) || []).length);
  for (const article of articles) assert.ok(body.includes('dateTime="' + article.datePublished + '"'));
  const text = body.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
  const words = text.split(" ").length;
  assert.ok(words >= 300);
  t.diagnostic(words + " words, " + faq.mainEntity.length + " answers, " + articles.length + " dated articles");
});
