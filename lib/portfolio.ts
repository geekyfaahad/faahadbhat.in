import { randomUUID } from "node:crypto";
import { changeContent, field, InputError, readContent } from "./content";
import { projects, type Project } from "../src/data/projects";

export const initialPortfolio = {
  revision: "",
  location: "Srinagar, Kashmir",
  role: "Full-stack developer & AI engineer",
  intro: "I build web apps and AI tools with Python, React and Next.js. My work helps teams plan trips, track stock and check news claims.",
  summary: "I’m a developer from Srinagar. I’ve built software for travel agencies, schools and pharmacies. Today I work across engineering and marketing at Chasing Horizons.",
  bio: "I’m a full-stack developer based in Srinagar, Kashmir. I build Python APIs, React interfaces, and AI search tools. At Chasing Horizons, I work as a digital marketing expert specializing in local SEO and analytics.",
  projects,
};

export type Portfolio = typeof initialPortfolio;

export function portfolioFrom(content: {portfolio?:Portfolio}) {
  return content.portfolio ?? initialPortfolio;
}
export async function readPortfolio() { return portfolioFrom(await readContent()); }

function toProject(item: unknown): Project {
  if (!item || typeof item !== "object") throw new InputError("Invalid project.");
  const p = item as Record<string,unknown>;
  const slug = field(p.slug, "project URL slug", 75);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new InputError("Use lowercase letters, numbers and single hyphens in project URLs.");
  let link;
  try {
    link = new URL(field(p.href,"project link",1000));
    if (link.protocol !== "https:" || link.username || link.password) throw new Error();
  } catch { throw new InputError("Enter an HTTPS link for " + slug + "."); }
  const image = projects.find(project => project.image && project.image === p.image)?.image;
  return {
    slug, href:link.href, ...(image ? { image } : {}),
    name:field(p.name,"project name",80),
    category:field(p.category,"category",80),
    stack:field(p.stack,"tech stack",220),
    description:field(p.description,"project description",240),
    details:field(p.details,"project details",3000),
  };
}
export function savePortfolio(body: Record<string,unknown>) {
  if (!Array.isArray(body.projects) || !body.projects.length || body.projects.length>60) {
    throw new InputError("Keep between 1 and 60 projects.");
  }
  const items = body.projects.map(toProject);
  if (new Set(items.map(p=>p.slug)).size!==items.length) throw new InputError("Give each project a unique URL.");
  const next: Portfolio = {
    revision:randomUUID(),
    location:field(body.location,"location",60),
    role:field(body.role,"role",85),
    intro:field(body.intro,"introduction",220),
    summary:field(body.summary,"homepage summary",450),
    bio:field(body.bio,"bio",1400),
    projects:items,
  };
  return changeContent(content=>{
    if (body.revision!==portfolioFrom(content).revision) throw new InputError("The portfolio changed in another tab. Reload before editing.",409);
    content.portfolio = next;
    return next;
  });
}
