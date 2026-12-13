import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Site, Intro } from "../../src/components/Site";
import { ToolListing } from "../../src/components/ToolListing";
import { readToolsManifest } from "../../lib/toolsStorage";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tools" };

export default async function ToolsPage() {
  const tools = (await readToolsManifest()).filter(t => t.published);
  return <Site>
    <Intro title="Tools">Developer utilities and downloadable ZIP bundles. Use the password I shared with you to download and extract a bundle.</Intro>
    {tools.length ? tools.map(tool => <ToolListing key={tool.slug} tool={tool}/>) :
      <div className="panel stack"><h2>No bundles available right now.</h2>
        <Link className="text-link" href="/work">Explore my projects <ArrowUpRight size={17}/></Link>
      </div>}
  </Site>;
}
