import assert from "node:assert/strict";
import test from "node:test";
import * as content from "../lib/content";
import * as portfolio from "../lib/portfolio";

test("guides appear at their IST release time with working links and unique search metadata", async()=>{
  const data = await content.readContent();
  const guides = data.posts.filter(p=>p.publishAt);
  const {plainText,related} = await import("../lib/blogSeo");
  const {projects} = await portfolio.readPortfolio();
  assert.equal(guides.length,10);
  for(const key of ["slug","seoTitle","metaDescription","publishAt"] as const) {
    assert.equal(new Set(guides.map(p=>p[key])).size,10);
  }
  for(const post of guides) {
    const at = Date.parse(post.publishAt!);
    assert.ok(!content.publishedArticles(data,at-1).includes(post));
    const visible = content.publishedArticles(data,at);
    assert.ok(visible.includes(post));
    assert.equal(Date.parse(post.updatedAt),at);
    assert.equal(post.date,post.publishAt!.slice(0,10));
    assert.match(post.publishAt!,/T(10|16):00:00\+05:30$/);
    assert.ok(post.seoTitle.length <= 65 && post.metaDescription.length <= 160);
    assert.ok(post.seoTitle.toLowerCase().includes(post.focusKeyword),post.slug);
    assert.ok(plainText(post.content).toLowerCase().includes(post.focusKeyword),post.slug);
    assert.match(post.content,/href="\/contact#meeting"/);
    for (const [,slug] of post.content.matchAll(/href="\/blog\/([^"]+)"/g)) {
      assert.ok(visible.some(p=>p.slug===slug && p.id!==post.id),slug);
    }
    for (const [,slug] of post.content.matchAll(/href="\/work\/([^"]+)"/g)) {
      assert.ok(projects.some(p=>p.slug===slug),slug);
    }
  }
  const missingDate = {...guides[0],publishAt:"invalid"};
  assert.deepEqual(related({},[missingDate]),[]);
  assert.deepEqual(content.publishedArticles({...data,posts:[missingDate]}),[]);
});
