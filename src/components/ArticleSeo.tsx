"use client";
import type { Article } from "../../lib/content";
import { description, plainText, related, slugify } from "../../lib/blogSeo";

type Props = { draft:Partial<Article>; posts:Article[]; insert:(post:Article)=>void };
export function ArticleSeo({draft,posts,insert}:Props) {
  const title=draft.seoTitle?.trim() || draft.title || "";
  const summary=description(draft);
  const slug=draft.slug?.trim() || slugify(draft.title || "");
  const content=draft.content || "";
  const words=plainText(content).split(/\s+/).filter(Boolean);
  const focus=draft.focusKeyword?.trim().toLowerCase();
  const headings=Array.from(content.matchAll(/<h([1-6])\b/gi),m=>Number(m[1]));
  const sentences=plainText(content.replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi," ").replace(/<\/p>/gi,". ")).split(/[.!?]+/);
  const long=sentences.filter(s=>s.trim().split(/\s+/).length>30).length;
  const checks:[boolean,string][]=[
    [title.length>0 && title.length<=65,"Concise search title"],
    [summary.length>=70 && summary.length<=165,"Descriptive summary"],
    [!!focus && title.toLowerCase().includes(focus),"Focus phrase in title"],
    [!!focus && plainText(content).toLowerCase().includes(focus),"Focus phrase in article"],
    [headings[0]===2 && headings.every((h,i)=>h>=2 && h<=(headings[i-1]||1)+1),"Section headings in order"],
    [!!words.length && !long,long ? long+" long sentences to review":"Short sentences"],
    [/<a\b[^>]*href=["']\/blog\//i.test(content),"Internal article link"],
    [(!draft.featuredImage || !!draft.imageAlt?.trim()) && (content.match(/<img\b[^>]*>/gi)||[]).every(tag=>/\balt=["'][^"']+["']/i.test(tag)),"Image descriptions"],
  ];
  const suggestions=related(draft,posts);
  return <section className="stack seo-panel">
    <h2>Search &amp; sharing</h2>
    <div className="seo-grid">
      <label>Focus keyword<input name="focusKeyword" defaultValue={draft.focusKeyword} maxLength={100}/></label>
      <label>Secondary keywords, comma separated<input name="secondaryKeywords" defaultValue={draft.secondaryKeywords} maxLength={500}/></label>
    </div>
    <label>URL slug<input name="slug" defaultValue={draft.slug} maxLength={100} placeholder={slug || "Generated from title"}/></label>
    {draft.id && <small>Changing the slug permanently redirects earlier URLs.</small>}
    <label>SEO title · {title.length} characters<input name="seoTitle" defaultValue={draft.seoTitle} placeholder={draft.title || "Use article title"} maxLength={220}/></label>
    <label>Meta description · {summary.length} characters<textarea name="metaDescription" rows={3} defaultValue={draft.metaDescription} placeholder="Use excerpt or opening text" maxLength={400}/></label>
    <div className="seo-grid">
      <label>Featured image URL<input name="featuredImage" type="url" maxLength={1500} defaultValue={draft.featuredImage} placeholder="https://…"/></label>
      <label>Image alt text<input name="imageAlt" required={!!draft.featuredImage} maxLength={250} defaultValue={draft.imageAlt}/></label>
    </div>
    <small>Leave the image blank to generate a social card from the article title.</small>
    <div className="seo-result">
      <div className="eyebrow">Google search preview</div>
      <small>faahadbhat.com › blog › {slug}</small>
      <div>{title || "Your article title"}</div>
      <p>{summary || "Your search description will appear here."}</p>
    </div>
    <h3 className="font-bold">Editorial checks · {words.length} words</h3>
    <ul className="seo-grid">{checks.map(([ok,label])=><li key={label}><span className={ok?"text-green-800":"text-orange-800"}>{ok?"✓":"Review"}</span> {label}</li>)}</ul>
    <small>These are writing suggestions. Search engines can display different titles and snippets.</small>
    {suggestions.length>0 && <div><h3 className="font-bold">Insert a related link at the cursor</h3>
      {suggestions.map(p=><button type="button" className="text-link text-left" key={p.id} onClick={()=>insert(p)}>{p.title}</button>)}
    </div>}
  </section>;
}
