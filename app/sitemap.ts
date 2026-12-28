import type { MetadataRoute } from "next";
import { publishedArticles, readContent } from "../lib/content";
import { portfolioFrom } from "../lib/portfolio";
import { readToolsManifest } from "../lib/toolsStorage";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const root = process.env.SITE_URL || "https://faahadbhat.com";
  const content = await readContent();
  const { pages } = content;
  const { projects } = portfolioFrom(content);
  const paths = ["/","/about","/work","/blog","/tools","/contact",
    ...projects.map(p => "/work/" + p.slug),
    ...pages.map(p => "/" + p.slug),
    ...(await readToolsManifest()).filter(t => t.published).map(t => "/tools/" + t.slug)];
  return [
    ...paths.map(path => ({ url: new URL(path, root).href })),
    ...publishedArticles(content).map(p=>({url:new URL("/blog/"+p.slug,root).href,lastModified:p.updatedAt})),
  ];
}
