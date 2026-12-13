import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Site } from "../../../src/components/Site";
import { ToolPreview } from "../../../src/components/ToolAccess";
import { ToolListing } from "../../../src/components/ToolListing";
import { getToolBySlug, getToolArchives } from "../../../lib/toolsStorage";

export const dynamic = "force-dynamic";
export const metadata = {title:"Tool bundle"};
export default async function Detail({params}:{params:Promise<{slug:string}>}) {
  const tool = await getToolBySlug((await params).slug);
  if (!tool?.published) notFound();
  return <Site>
    <Link className="back" href="/tools"><ArrowLeft size={17}/> All tools</Link>
    <ToolListing tool={tool} detail/>
    {tool.hasWebApp && tool.encryption && <ToolPreview slug={tool.slug} name={tool.name}/>}
    <section className="panel stack"><h2>Included files</h2>
      {getToolArchives(tool).map(f=><p key={f.id}>{f.fileName}</p>)}
    </section>
  </Site>;
}
