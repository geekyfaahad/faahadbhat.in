import { plainText, scheduled, slugify } from "./blogSeo";
import { matches } from "./blogUrls";
import type { Portfolio } from "./portfolio";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sanitize from "sanitize-html";
import published from "../src/data/publishedPosts.json";
import guides from "../src/data/projectGuides.json";
import { getToolsAdminAccess, TOOLS_ADMIN_PRIVATE_HEADERS } from "./toolsAdminSession";

export const contentDir = path.resolve("data", "portfolio");
export type Article = Omit<typeof published[number],"sourceUpdatedAt"> & {aliases:string[]; publishAt?:string};

function upgrade(post:Article): Article {
  if (post.slug) return {...post, aliases:post.aliases ?? []};
  const seed = published.find(p=>p.id===post.id);
  // Only replace the original snapshot. Keep owner edits, publication state and private drafts.
  const original = seed && seed.sourceUpdatedAt === post.updatedAt;
  const base = original ? {...seed,published:post.published} : post;
  return {
    ...base, slug:seed?.slug || post.id, aliases:[],
    focusKeyword:base.focusKeyword ?? "", secondaryKeywords:base.secondaryKeywords ?? "",
    seoTitle:base.seoTitle ?? "", metaDescription:base.metaDescription ?? "",
    featuredImage:base.featuredImage ?? "", imageAlt:base.imageAlt ?? "",
  };
}
export type Message = { id: string; name: string; email: string; message: string; createdAt: string };
export type SitePage = { id: string; slug: string; createdAt: string; files: { path: string; size: number }[] };
export type Content = { portfolio?:Portfolio; posts: Article[]; messages: Message[]; pages: SitePage[]; importedGuides?:string[] };
const indexPath = path.join(contentDir, "index.json");

export function cleanHtml(html: string) {
  return sanitize(html, {
    allowedTags: ["p", "br", "span", "h2", "h3", "h4", "blockquote", "strong", "b", "em", "i", "u", "s",
      "ol", "ul", "li", "pre", "code", "a", "img", "hr", "table", "thead", "tbody", "tr", "th", "td"],
    allowedAttributes: { a: ["href", "title"], img: ["src", "alt", "title"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
  });
}

// Save the import history with the next content write so owner edits and deletions stick.
const guidePosts: Article[] = guides.map(({blocks, ...guide}) => {
  const content = cleanHtml(blocks.join(""));
  const date = new Date(guide.publishAt).toISOString();
  return {
    ...guide, id:guide.slug, aliases:[], published:true, date:date.slice(0,10),
    createdAt:"2026-12-28", updatedAt:date, seoTitle:guide.title, metaDescription:guide.excerpt,
    featuredImage:"", imageAlt:"", content,
    readTime:Math.ceil(plainText(content).split(/\s+/).length / 200) + " min read",
  };
});

function includeGuides(data:Content) {
  const imported = new Set(data.importedGuides);
  for (const post of guidePosts) {
    if (imported.has(post.id)) continue;
    if (!data.posts.some(p => matches(p,post.slug))) data.posts.push(structuredClone(post));
    imported.add(post.id);
  }
  data.importedGuides = [...imported];
  return data;
}

export async function readContent(): Promise<Content> {
  try {
    const data:Content = JSON.parse(await fs.readFile(indexPath, "utf8"));
    data.posts = data.posts.map(upgrade);
    return includeGuides(data);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return includeGuides({ posts: published.map(post => ({ ...post, aliases:[], content: cleanHtml(post.content) })), messages: [], pages: [] });
  }
}

export function publishedArticles(content: Content, now = Date.now()) {
  return content.posts.filter(p => p.published && !scheduled(p,now)).sort((a,b) => b.date.localeCompare(a.date));
}

export async function articles() {
  return publishedArticles(await readContent());
}

const state = globalThis as typeof globalThis & { portfolioWrites?: Promise<void> };

// Serialize read-modify-write operations within the same Node host as the Tus store.
export function changeContent<T>(apply: (content: Content) => T): Promise<T> {
  const pending = (state.portfolioWrites ?? Promise.resolve()).then(async () => {
    const content = await readContent();
    const result = apply(content);
    await fs.mkdir(contentDir, { recursive: true, mode: 0o700 });
    const temp = path.join(contentDir, randomUUID() + ".tmp");
    try {
      await fs.writeFile(temp, JSON.stringify(content), { mode: 0o600, flag: "wx" });
      await fs.rename(temp, indexPath);
    } catch (error) {
      await fs.rm(temp, { force: true }).catch(() => {});
      throw error;
    }
    return result;
  });
  state.portfolioWrites = pending.then(() => undefined, () => undefined);
  return pending;
}

export class InputError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function apiError(error: unknown) {
  if (error instanceof InputError) return Response.json({ error: error.message }, { status: error.status });
  console.error("Portfolio storage operation failed", error);
  return Response.json({ error: "Could not access server storage. Please try again." }, { status: 500 });
}

export async function adminApi(req: Request, run: () => Promise<unknown>, status = 200) {
  const access = getToolsAdminAccess(req);
  if (access.response) return access.response;
  try {
    return Response.json(await run(), { status, headers: TOOLS_ADMIN_PRIVATE_HEADERS });
  } catch (error) {
    return apiError(error);
  }
}

export async function readJson(req: Request, limit = 512 * 1024) {
  if (!req.headers.get("content-type")?.startsWith("application/json") || !req.body) {
    throw new InputError("Expected JSON.", 415);
  }
  const reader = req.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => undefined);
        throw new InputError("Submission is too large.", 413);
      }
      parts.push(value);
    }
    const body = JSON.parse(Buffer.concat(parts).toString("utf8"));
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch (error) {
    if (error instanceof InputError) throw error;
  } finally {
    reader.releaseLock();
  }
  throw new InputError("Invalid JSON.");
}

export function field(value: unknown, label: string, max: number) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new InputError("Enter a valid " + label + " (up to " + max + " characters).");
  }
  return value.trim();
}

export function saveArticle(body: Record<string, unknown>, id?: string) {
  return changeContent(({ posts }) => {
    const existing = posts.find(post => post.id === id);
    if (id && !existing) throw new InputError("Post not found.", 404);
    const values = { ...existing, ...body };
    const title = field(values.title, "title", 220);
    const content = cleanHtml(field(values.content, "post", 400000));
    const plain = sanitize(content, { allowedTags: [], allowedAttributes: {} }).trim();
    if (!plain) throw new InputError("Write some text before saving.");
    const now = new Date().toISOString();
    const articleId = existing?.id ?? randomUUID();
    const optional = (value:unknown, max:number) => typeof value==="string" && value.trim()
      ? field(value,"SEO field",max) : "";
    const slug = optional(values.slug,100) || slugify(title) || articleId;
    if ((slug !== existing?.slug && slug !== slugify(slug)) || ["admin","preview","feed"].includes(slug) ||
        posts.some(p=>p.id!==id && matches(p,slug))) {
      throw new InputError("Choose a unique lowercase URL slug with letters, numbers and hyphens.",409);
    }
    const aliases = new Set(existing?.aliases ?? []);
    if (existing && existing.slug !== slug) aliases.add(existing.slug);
    aliases.delete(slug);
    const featuredImage = optional(values.featuredImage,1500);
    const imageAlt = optional(values.imageAlt,250);
    if (featuredImage) {
      if (!imageAlt) throw new InputError("Describe the featured image in the alt text field.");
      try {
        const url = new URL(featuredImage);
        if (url.protocol!=="https:" || url.username || url.password) throw new Error();
      } catch { throw new InputError("Use an HTTPS image URL."); }
    }
    const post: Article = {
      id: articleId, slug, aliases:[...aliases], featuredImage, imageAlt,
      focusKeyword:optional(values.focusKeyword,100),secondaryKeywords:optional(values.secondaryKeywords,500),
      seoTitle:optional(values.seoTitle,220),metaDescription:optional(values.metaDescription,400),
      title,
      content,
      excerpt: typeof values.excerpt === "string" ? values.excerpt.trim().slice(0,600) : "",
      tags: Array.isArray(values.tags) ? values.tags.slice(0,24).map(tag => field(tag, "tag", 80)) : [],
      date: existing?.date ?? now.slice(0,10),
      published: values.published === true,
      readTime: Math.ceil(plain.split(/\s+/).length / 200) + " min read",
      createdAt: existing?.createdAt ?? now,
      updatedAt: existing?.publishAt && scheduled(existing) ? new Date(existing.publishAt).toISOString() : now,
    };
    if (existing) Object.assign(existing, post);
    else posts.unshift(post);
    return { id: post.id, ok: true };
  });
}
