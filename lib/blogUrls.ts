import type { Article } from "./content";

export const origin = new URL(process.env.SITE_URL || "https://faahadbhat.com").origin;
export const publisher = { "@type":"Person", name:"Faahad Bhat", url:origin+"/about" };

export function articleKeywords(post:Article) {
  const terms = [post.focusKeyword, ...post.tags, ...post.secondaryKeywords.split(",")];
  const seen = new Set<string>();
  const keywords = terms.map(t=>t.trim()).filter(term=>{
    const key = term.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return keywords.length ? keywords : [post.title];
}

export function matches(post:Article, key:string) {
  return post.slug===key || post.id===key || post.aliases.includes(key);
}
export function cover(post:Article) {
  return new URL(post.featuredImage || "/blog/"+post.slug+"/cover", origin).href;
}
export function coverAlt(post:Article) {
  return post.imageAlt || post.title+" by Faahad Bhat";
}
