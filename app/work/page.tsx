import { readPortfolio } from "../../lib/portfolio";
export const dynamic = "force-dynamic";
import { Gallery, Intro, Site } from "../../src/components/Site";
export const metadata = {title:"Work"};
export default async function Work() {
  return <Site>
    <Intro title="Work">Some of the products I’ve worked on, from travel software to open-source utilities.</Intro>
    <Gallery projects={(await readPortfolio()).projects}/>
  </Site>;
}
