import type { Article } from "./content";

export function scheduled(post:Partial<Article>, now = Date.now()) {
  return post.publishAt !== undefined && !(Date.parse(post.publishAt) <= now);
}

export function slugify(text:string) {
  return text.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g,"")
    .replace(/[^a-z0-9]+/g,"-").slice(0,100).replace(/^-+|-+$/g,"");
}

export function plainText(html:string) {
  return html.replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&")
    .replace(/\s+/g," ").trim();
}

export function description(post:Partial<Article>) {
  return post.metaDescription?.trim() || post.excerpt?.trim() || plainText(post.content || "").slice(0,160);
}

export function related(post:Partial<Article>, posts:Article[]) {
  const topics = (p:Partial<Article>) => new Set([p.focusKeyword,p.secondaryKeywords,...(p.tags||[]),p.title]
    .join(" ").toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2 && !["with","the","for","how","and","your","from"].includes(w)));
  const mine=topics(post);
  const score=(p:Article)=>[...topics(p)].filter(w=>mine.has(w)).length +
    (post.content?.includes('href="/blog/'+p.slug+'"') ? 10 : 0);
  return posts.filter(p=>p.published && !scheduled(p) && p.id!==post.id).sort((a,b)=>score(b)-score(a)).slice(0,3);
}
