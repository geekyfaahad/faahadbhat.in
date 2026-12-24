import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Site, Artwork, SectionHeading } from "../../../src/components/Site";
import { readPortfolio } from "../../../lib/portfolio";
import { projectNotes } from "../../../src/data/projectNotes";
import { PageNotes } from "../../../src/components/PageNotes";
export const dynamic = "force-dynamic";

type Props = {params: Promise<{slug:string}>};
async function find({params}: Props) {
  const {slug} = await params;
  const {projects} = await readPortfolio();
  const project = projects.find(p=>p.slug === slug) ?? notFound();
  return {project, projects};
}
export async function generateMetadata(props: Props) {
  const {project} = await find(props);
  return {title: project.name, description:project.description, alternates:{canonical:"/work/"+project.slug}};
}
export default async function ProjectPage(props: Props) {
  const {project:p, projects} = await find(props);
  const next = projects[(projects.indexOf(p)+1)%projects.length];
  const notes = projectNotes.get(p.slug);
  return <Site>
    <Link className="back" href="/work"><ArrowLeft size={17}/> All work</Link>
    <article className="case">
      <div><span className="eyebrow">{p.category}</span><h1>{p.name}<em>.</em></h1>
        <p className="lead">{p.details}</p><p>{p.stack}</p>
        <a className="pill" href={p.href}>{p.href.startsWith("https://github.com/") ? "View on GitHub" : "Visit project"} <ArrowUpRight size={17}/></a>
      </div>
      <Artwork project={p}/>
    </article>
    {notes && <PageNotes sections={notes}/>}
    {projects.length>1 && <section className="block-section"><SectionHeading href={"/work/"+next.slug} label={next.name}>Next project</SectionHeading></section>}
  </Site>;
}
