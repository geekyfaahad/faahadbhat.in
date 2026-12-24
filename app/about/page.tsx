import { readPortfolio } from "../../lib/portfolio";
export const dynamic = "force-dynamic";
import Image from "next/image";
import { Site, Cv, Socials, SectionHeading } from "../../src/components/Site";
import { EXPERIENCE, SKILL_GROUPS } from "../../src/data/projects";
export const metadata = {
  title: "About",
  description: "Explore Faahad Bhat’s work history, education and skills across full stack development, Python APIs, AI search and local SEO in Srinagar.",
  alternates: { canonical: "/about" },
};
export default async function About() {
  const { bio } = await readPortfolio();
  const match = /\blocal SEO\b/i.exec(bio);
  return <Site>
    <section className="bio">
      <div><span className="eyebrow">About me</span><h1>I’m Faahad<em>.</em></h1>
        <p className="lead">
          {match && /Chasing Horizons/i.test(bio) ? <>
            {bio.slice(0, match.index)}
            <a
              href="https://www.google.com/search?q=Chasing+Horizons+Srinagar+Kashmir"
              className="underline underline-offset-4 decoration-orange-600 hover:text-orange-800"
              aria-label="Local SEO — search Google for Chasing Horizons in Srinagar, Kashmir"
              target="_blank"
              rel="noopener noreferrer"
            >{match[0]}</a>
            {bio.slice(match.index + match[0].length)}
          </> : bio}
        </p>
        <div className="actions"><Cv/><Socials/></div>
      </div>
      <Image src="/faahad.webp" alt="Faahad Bhat" width={256} height={256} unoptimized/>
    </section>
    <section className="block-section">
      <SectionHeading>Experience</SectionHeading>
      {EXPERIENCE.map(job=><div key={job.company} className="resume-row"><span>{job.period}</span>
        <div><h3>{job.role}</h3><strong>{job.company} · {job.location}</strong><p>{job.summary}</p></div>
      </div>)}
    </section>
    <section className="block-section">
      <SectionHeading>Skills</SectionHeading>
      {SKILL_GROUPS.map(group=><div className="resume-row" key={group.label}><strong>{group.label}</strong><p>{group.items}</p></div>)}
    </section>
    <section className="block-section">
      <SectionHeading>Education</SectionHeading>
      <p className="lead">I studied Mathematics and Computer Science at NIELIT. Before my bachelor’s degree, I completed an Advanced Diploma in Computer Applications, explored Python through robotics and IoT, and trained as a Computer Operator and Programming Assistant at ITI Srinagar.</p>
    </section>
  </Site>;
}
