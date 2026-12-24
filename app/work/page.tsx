import { readPortfolio } from "../../lib/portfolio";
export const dynamic = "force-dynamic";
import { Gallery, Intro, SectionHeading, Site } from "../../src/components/Site";
export const metadata = {
  title: "Software projects and case studies",
  description: "Explore Faahad Bhat’s software projects, from travel booking and school records to AI news search, cloud storage and browser-based invoicing.",
  alternates: { canonical: "/work" },
};
export default async function Work() {
  return <Site>
    <Intro title="Work">I build software for travel teams, schools and shops, along with smaller tools for everyday tasks. Open a project to see how it works, which technologies I used and where to find the live product or source code.</Intro>
    <section className="block-section">
      <SectionHeading>Project collection</SectionHeading>
      <Gallery projects={(await readPortfolio()).projects}/>
    </section>
  </Site>;
}
