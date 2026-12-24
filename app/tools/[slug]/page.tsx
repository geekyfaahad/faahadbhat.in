import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Site } from "../../../src/components/Site";
import { ToolPreview } from "../../../src/components/ToolAccess";
import { ToolListing } from "../../../src/components/ToolListing";
import { getToolBySlug, getToolArchives } from "../../../lib/toolsStorage";
import { PageNotes } from "../../../src/components/PageNotes";
import { toolGuides } from "../../../src/data/toolGuides";
import { cache } from "react";

export const dynamic = "force-dynamic";
type Props = {params:Promise<{slug:string}>};
const publishedTool = cache(async (slug: string) => {
  const tool = await getToolBySlug(slug);
  if (!tool?.published) notFound();
  return tool;
});

export async function generateMetadata({params}: Props) {
  const tool = await publishedTool((await params).slug);
  const guide = toolGuides.get(tool.slug);
  return {
    title: guide?.title ?? tool.name,
    description: guide?.description ?? `View the included files for ${tool.name} version ${tool.version} and download the password-protected ZIP bundle from Faahad Bhat.`,
    alternates: { canonical: "/tools/"+tool.slug },
  };
}

export default async function Detail({params}:Props) {
  const tool = await publishedTool((await params).slug);
  const guide = toolGuides.get(tool.slug);
  return <Site>
    <Link className="back" href="/tools"><ArrowLeft size={17}/> All tools</Link>
    <ToolListing tool={tool} detail/>
    {tool.hasWebApp && tool.encryption && <ToolPreview slug={tool.slug} name={tool.name}/>}
    <section className="panel stack"><h2>Included files</h2>
      {getToolArchives(tool).map(f=><p key={f.id}>{f.fileName}</p>)}
    </section>
    {guide && <PageNotes sections={guide.sections}/>}
  </Site>;
}
