import { readPortfolio } from "../../lib/portfolio";
import Image from "next/image";

import { ArrowDown, MapPin } from "lucide-react";
import { Site, Gallery, Cv, Socials, SectionHeading } from "./Site";
import { articles } from "../../lib/content";
import { ArticleList } from "./Writing";

export async function HomePage() {
  const profile = await readPortfolio();
  const posts = (await articles()).slice(0,3);
  return <Site>
    <section className="hero">
      <div className="hero-copy">
        <div className="place"><MapPin size={16} strokeWidth={2.3}/> {profile.location}</div>
        <h1>Faahad Bhat<em>.</em></h1>
        <h2>{profile.role}</h2>
        <p>{profile.intro}</p>
        <div className="actions">
          <a className="pill" href="#work">View my work <ArrowDown size={17}/></a>
          <Cv/>
        </div>
        <Socials/>
      </div>
      <Image className="landscape" src="/kashmir.webp" width={1536} height={1024}
        alt="A shikara on Dal Lake beneath the mountains of Kashmir" priority unoptimized/>
    </section>
    <section className="block-section" id="work">
      <SectionHeading href="/work" label="All projects">Selected work</SectionHeading>
      <Gallery projects={profile.projects} featured/>
    </section>
    <section className="block-section">
      <SectionHeading href="/about" label="About me">About</SectionHeading>
      <p className="statement">{profile.summary}</p>
    </section>
    {posts.length > 0 && <section className="block-section">
      <SectionHeading href="/blog" label="All articles">Latest writing</SectionHeading>
      <ArticleList posts={posts}/>
    </section>}
  </Site>;
}
