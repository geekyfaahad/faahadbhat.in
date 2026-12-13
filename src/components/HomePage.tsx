import { portfolioFrom } from "../../lib/portfolio";
import small from "./kashmir-480.avif";
import medium from "./kashmir-660.avif";
import large from "./kashmir-1024.avif";
import wide from "./kashmir-1290.avif";

import { ArrowDown, MapPin } from "lucide-react";
import { Site, Gallery, Cv, Socials, SectionHeading } from "./Site";
import { publishedArticles, readContent } from "../../lib/content";
import { ArticleList } from "./Writing";

const landscapeSources = [small, medium, large, wide]
  .map(image => `${image.src} ${image.width}w`).join(", ");

export async function HomePage() {
  const content = await readContent();
  const profile = portfolioFrom(content);
  const posts = publishedArticles(content).slice(0, 3);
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
      <picture>
        <source type="image/avif" srcSet={landscapeSources}
          sizes="(max-width: 780px) min(89vw, 500px), (max-width: 1000px) 48.6vw, min(47.73vw, 644px)" />
        <img className="landscape" src="/kashmir.webp" width={1536} height={1024}
          alt="A shikara on Dal Lake beneath the mountains of Kashmir" fetchPriority="high"/>
      </picture>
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
