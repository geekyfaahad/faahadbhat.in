import { notFound } from "next/navigation";
import { readContent } from "../../lib/content";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = (await readContent()).pages.find(p => p.slug === slug);
  if (!page) notFound();
  return <iframe title={page.slug} className="w-full h-dvh bg-white" sandbox="allow-scripts"
    src={"/api/pages/" + page.id + "/assets/index.html"} />;
}
