import { portfolioFrom } from "../../lib/portfolio";
import small from "./kashmir-480.avif";
import medium from "./kashmir-660.avif";
import large from "./kashmir-1024.avif";
import wide from "./kashmir-1290.avif";

import { ArrowDown, MapPin } from "lucide-react";
import { Site, Gallery, Cv, Socials, SectionHeading } from "./Site";
import { publishedArticles, readContent } from "../../lib/content";
import { ArticleList } from "./Writing";
import Link from "next/link";
import { cover, origin } from "../../lib/blogUrls";
import { SectionTool } from "./SectionTool";

const answers = [
  ["developer", "Who is Faahad Bhat?",
    "Faahad Bhat is a full stack developer based in Srinagar, Kashmir. He builds web apps with React and Python. His work ranges from tools that help travel agents plan trips to apps that help shop owners print bills. He also writes about web development."],
  ["travel", "How does TravYaam help a travel agent?",
    "TravYaam is a tool for travel teams to track a trip from the first call to the final booking. An agent can look up a guest, see the route they chose and find out when to call back. Each agency keeps its records separate."],
  ["news", "How does Awaaz AI check a news claim?",
    "Awaaz AI is a search tool that finds news reports about a claim. It looks for the meaning of a phrase, so the words need not match. You can read a short summary, then compare the claim with what the sources actually said."],
  ["invoices", "What happens if I reload a draft in Bill Book?",
    "Bill Book saves your draft in the browser as you work. If you refresh the page, you can pick up where you left off and add more items. When you print the bill, the app leaves out the buttons and edit fields."],
  ["stack", "What does a full stack developer do?",
    "A full stack developer builds both the screen you use and the code that runs on the server. For a school app, that might mean a React form to mark each child present and a Python service to save the class record."],
] as const;

const steps = [
  "Describe who will use the app and the task they need to get done.",
  "Share an example of how the task works now and where it slows you down.",
  "Open the contact form, add your name and email, and send the brief as your message.",
];

const landscapeSources = [small, medium, large, wide]
  .map(image => `${image.src} ${image.width}w`).join(", ");

export async function HomePage() {
  const content = await readContent();
  const profile = portfolioFrom(content);
  const posts = publishedArticles(content).slice(0, 3);
  const author = { "@id": origin + "/#person" };
  const schema = [
    {
      "@type": "FAQPage", "@id": origin + "/#questions", name: "Questions about Faahad Bhat’s work",
      description: "How Faahad builds web apps for travel teams, news research and invoicing.",
      author, publisher: author, inLanguage: "en",
      url: origin + "/#questions", isPartOf: { "@id": origin + "/#website" },
      speakable: { "@type": "SpeakableSpecification", cssSelector: [".home-answer"] },
      mainEntity: answers.map(([id, name, text]) => ({
        "@type": "Question", name, text: name, url: origin + "/#" + id,
        acceptedAnswer: { "@type": "Answer", text },
      })),
    },
    {
      "@type": "HowTo", name: "How to send a project brief", url: origin + "/#brief",
      description: "Describe the task and the people who need it, then send Faahad the details.",
      author, inLanguage: "en", mainEntityOfPage: origin + "/#brief",
      step: steps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text })),
    },
    ...posts.map(post => ({
      "@type": "Article", headline: post.title, url: origin + "/blog/" + post.slug,
      datePublished: post.date, author, description: post.excerpt,
      dateModified: post.updatedAt, publisher: author, mainEntityOfPage: origin + "/blog/" + post.slug,
      image: cover(post),
    })),
  ];
  return <Site>
    {schema.map(item => <script key={item.url} type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify({"@context":"https://schema.org", ...item}).replace(/</g, "\\u003c") }}/>)}
    <SectionTool/>
    <section className="hero">
      <div className="hero-copy">
        <div className="place"><MapPin size={16} strokeWidth={2.3}/> {profile.location}</div>
        <h1 id="faahad">Faahad Bhat<em>.</em>{" "}<span className="role">{profile.role}</span></h1>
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
          alt="A shikara on Dal Lake beneath the mountains of Kashmir" loading="eager" fetchPriority="high"/>
      </picture>
    </section>
    <nav className="home-links" aria-label="On this page">
      <a href="#work">Projects</a><a href="#about">About</a>
      <a href="#writing">Writing</a><a href="#questions">Questions</a><a href="#brief">Project brief</a>
    </nav>
    <section className="block-section" id="work">
      <SectionHeading href="/work" label="All projects">Selected work</SectionHeading>
      <Gallery projects={profile.projects} featured/>
      {profile.projects.length >= 3 && <div className="project-table">
        <table>
          <caption>Compare projects</caption>
          <thead><tr><th scope="col">Project</th><th scope="col">Focus</th><th scope="col">Built with</th></tr></thead>
          <tbody>{profile.projects.slice(0,3).map(p => <tr key={p.slug}>
            <th scope="row"><Link href={"/work/"+p.slug}>{p.name}</Link></th><td>{p.category}</td><td>{p.stack}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
    <section className="block-section">
      <SectionHeading id="about" href="/about" label="About me">About</SectionHeading>
      <p className="statement">{profile.summary}</p>
      <dl className="home-links">
        <div><dt className="font-bold">Role</dt><dd>{profile.role}</dd></div>
        <div><dt className="font-bold">Based in</dt><dd>{profile.location}</dd></div>
        <div><dt className="font-bold">Email</dt><dd><a href="mailto:geekyfaahad@gmail.com">geekyfaahad@gmail.com</a></dd></div>
      </dl>
    </section>
    <section className="block-section">
      <SectionHeading id="writing" href="/blog" label="All articles">Latest writing</SectionHeading>
      <form className="search home-search" role="search" action="/blog" method="get"
        {...{toolname:"siteSearch", tooldescription:"Search Faahad Bhat’s published articles by topic."}}>
        <label htmlFor="article-search" className="sr-only">Search articles</label>
        <input id="article-search" name="q" type="search" placeholder="Search articles" maxLength={120} required
          {...{toolparamdescription:"Topic or keyword, such as Python or React"}}/>
        <button type="submit">Search</button>
      </form>
      {posts.length > 0 && <ArticleList posts={posts}/>}
    </section>
    <section className="block-section">
      <SectionHeading id="questions">Common questions</SectionHeading>
      <div className="home-qa">
        {answers.map(([id, question, answer]) => <div key={id}>
          <h3 id={id}>{question}</h3><p className="home-answer">{answer}</p>
        </div>)}
      </div>
    </section>
    <section className="block-section">
      <h2 className="brief-title" id="brief">How to send a project brief</h2>
      <ol className="brief-steps">{steps.map(step => <li key={step}>{step}</li>)}</ol>
      <Link className="pill" href="/contact">Open contact form</Link>
    </section>
  </Site>;
}
