import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "../../../src/components/SiteHeader";
import { getToolBySlug } from "../../../lib/toolsStorage";

export const dynamic = "force-dynamic";

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool || !tool.published) {
    return { title: "Tool Not Found — Faahad Bhat" };
  }
  return {
    title: `${tool.name} — Tools | Faahad Bhat`,
    description: tool.description || `${tool.name} utility hosted by Faahad Bhat.`,
  };
}

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);

  if (!tool || !tool.published) {
    notFound();
  }

  const appUrl = `/tools/${encodeURIComponent(tool.slug)}/app`;
  const downloadUrl = `/api/tools/${encodeURIComponent(tool.slug)}/download`;

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#0a1626] via-[#0e141b] to-[#0e141b] text-white">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-8">
        <SiteHeader active="tools" />
      </div>

      <article className="max-w-5xl mx-auto px-6 py-6 pb-20">
        <Link
          href="/tools"
          className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors mb-6 font-satoshi"
        >
          &larr; Back to Tools
        </Link>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-satoshi mb-2">
              <span className="uppercase tracking-wider text-[#f27b53]">{tool.category}</span>
              <span className="text-gray-600">•</span>
              <span className="text-gray-400">v{tool.version}</span>
              <span className="text-gray-600">•</span>
              <span className="text-gray-400">{formatBytes(tool.zipSize)}</span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-white">
              {tool.name}
            </h1>
            {tool.description && (
              <p className="mt-2 text-sm sm:text-base text-gray-300 max-w-2xl font-satoshi">
                {tool.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 font-satoshi text-sm">
            {tool.hasWebApp && (
              <a
                href={appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg transition-colors"
              >
                Open Fullscreen &nearr;
              </a>
            )}
            <a
              href={downloadUrl}
              download
              className="bg-[#f27b53] hover:bg-[#e16a42] text-white font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Download ZIP
            </a>
          </div>
        </div>

        {tool.hasWebApp && (
          <div className="mb-8 rounded-xl overflow-hidden border border-white/15 bg-black/40 shadow-2xl">
            <iframe
              src={appUrl}
              title={tool.name}
              className="w-full h-[70vh] min-h-[480px] bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups"
            />
          </div>
        )}

        <section className="bg-white/[0.03] border border-white/10 rounded-xl p-5 font-satoshi">
          <h2 className="text-sm font-semibold text-white mb-3">
            Package Contents ({tool.files.length} file{tool.files.length === 1 ? "" : "s"})
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-gray-400">
            {tool.files.map((file) => (
              <li key={file} className="truncate font-mono">
                {file}
              </li>
            ))}
          </ul>
        </section>
      </article>
    </main>
  );
}
