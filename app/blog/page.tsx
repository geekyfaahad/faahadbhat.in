import { publicRobots, searchRobots } from "../../lib/robots";
import { origin, publisher } from "../../lib/blogUrls";
import Link from "next/link";
import { Search } from "lucide-react";
import { Site, Intro } from "../../src/components/Site";
import { ArticleList } from "../../src/components/Writing";
import { articles } from "../../lib/content";

const keywords = ["Python", "React", "Git", "Linux", "Web development", "Deployment", "Business software"];
export const dynamic = "force-dynamic";
export async function generateMetadata({searchParams}:{searchParams:Promise<{q?:string}>}) {
  const filtered = !!(await searchParams).q;
  const title="Business Software, Python and Web Development";
  const description="Read Faahad Bhat’s guides to planning a business website, choosing software and building web apps with Python, React, Git and Linux.";
  return {title,description,keywords,alternates:{canonical:"/blog"},robots:filtered ? searchRobots : publicRobots,
    openGraph:{title,description,url:"/blog",images:["/kashmir.webp"]},
    twitter:{card:"summary_large_image" as const,title,description,images:["/kashmir.webp"]}};
}

export default async function Blog({ searchParams }: {searchParams: Promise<{q?:string}>}) {
  const query = (await searchParams).q;
  const q = typeof query === "string" ? query.trim().slice(0,120) : "";
  const posts = (await articles()).filter(p => [p.title,p.excerpt,p.focusKeyword,p.secondaryKeywords,...p.tags].join(" ").toLowerCase().includes(q.toLowerCase()));
  const blog = {"@context":"https://schema.org","@type":"Blog",name:"Writing by "+publisher.name,url:origin+"/blog",publisher,keywords};
  return <Site>
    {!q && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(blog)}}/>}
    <div className="between search-strip"><Intro title="Writing">Project guides for business owners and technical notes for developers.</Intro>
      <form action="/blog" role="search" className="search">
        <input aria-label="Search articles" name="q" defaultValue={q} type="search" placeholder="Search articles" maxLength={120}/>
        <button aria-label="Search"><Search size={19}/></button>
      </form>
    </div>
    {q && <div className="between mb-6"><span>{posts.length} results for “{q}”</span><Link className="underline" href="/blog">Clear search</Link></div>}
    {posts.length ? <ArticleList posts={posts} heading="h2"/> : <p>{q ? "Try a different keyword." : "No published articles yet."}</p>}
  </Site>;
}
