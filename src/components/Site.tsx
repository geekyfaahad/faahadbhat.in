import { ArrowUpRight, Github, Linkedin, Mail, Download } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { SiteHeader } from "./SiteHeader";
import type { Project } from "../data/projects";

export function Socials() {
  return <div className="socials">
    <a aria-label="GitHub" href="https://github.com/geekyfaahad"><Github/></a>
    <a aria-label="LinkedIn" href="https://www.linkedin.com/in/geekyfaahad/"><Linkedin/></a>
    <a aria-label="Email Faahad" href="mailto:geekyfaahad@gmail.com"><Mail/></a>
  </div>;
}

export function Cv() {
  return <a className="pill outline-pill" href="/resume.pdf" download="Faahad-Bhat-CV.pdf">Download CV <Download size={17}/></a>;
}

export function Site({children}: {children: React.ReactNode}) {
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <SiteHeader/>
    <main className="wrap" id="main">{children}</main>
    <footer className="wrap foot">
      <div className="foot-top"><div><span className="eyebrow">Get in touch</span>
        <Link href="/contact">Let’s talk <ArrowUpRight /></Link></div><Socials/></div>
      <div className="between"><small>© {new Date().getFullYear()} Faahad Bhat</small>
        <Link href="/login" prefetch={false}>Admin login</Link></div>
    </footer>
  </>;
}

export function SectionHeading({children, href, label, id}: {id?: string; children: React.ReactNode; href?: string; label?: string}) {
  return <div className="section-heading between">
    <h2 id={id}><svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      {[0,30,60,90,120,150].map(deg => <path key={deg} d="M16 0v32" stroke="currentColor" strokeWidth="3.5" transform={"rotate("+deg+" 16 16)"}/>)}
    </svg>{children}</h2>
    {href && <Link className="text-link" href={href}>{label}<ArrowUpRight size={17}/></Link>}
  </div>;
}

export function Intro({title, children}: {title: string; children?: React.ReactNode}) {
  return <div className="intro"><h1>{title}<em>.</em></h1>{children && <p className="lead">{children}</p>}</div>;
}

export function Artwork({project}: {project: Project}) {
  return <div className={"art " + (project.image === "/awaaz.webp" ? "awaaz-ai" : project.image === "/bill-book.webp" ? "bill-book" : project.image ? "travyaam" : "wordmark")}>
    {project.image ? <div className="window">
      <div aria-hidden="true"><i/><i/><i/></div>
      <Image src={project.image} alt={project.name + " interface"} width={720} height={405} unoptimized/>
    </div> : <span>{project.name}</span>}
  </div>;
}

export function Gallery({projects, featured = false}: {projects: Project[]; featured?: boolean}) {
  return <div className="gallery">
    {projects.slice(0,featured ? 2 : undefined).map(p =>
      <Link key={p.slug} href={"/work/"+p.slug} className="project">
        <Artwork project={p}/>
        <h3 id={"project-"+p.slug} className="between">{p.name} <ArrowUpRight/></h3>
        <p>{p.description}</p>
      </Link>)}
  </div>;
}
