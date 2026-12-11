import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "../../src/components/SiteHeader";
import { getToolArchives, readToolsManifest } from "../../lib/toolsStorage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tools — Faahad Bhat",
  description:
    "Interactive web utilities, scripts, and downloadable tool packages built by Faahad Bhat.",
  alternates: {
    canonical: "https://faahadbhat.com/tools",
  },
};

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default async function ToolsPage() {
  const tools = (await readToolsManifest()).filter((t) => t.published);

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#0a1626] via-[#0e141b] to-[#0e141b] text-white">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-8">
        <SiteHeader active="tools" />
      </div>

      <section className="max-w-4xl mx-auto px-6 py-8 pb-20">
        <div className="mb-10">
          <h1 className="font-editorial text-4xl sm:text-5xl font-normal tracking-[-0.02em] mb-3">
            Tools &amp; Utilities
          </h1>
          <p className="text-gray-400 text-base sm:text-lg font-satoshi">
            Self-hosted web tools and downloadable developer utilities.
          </p>
        </div>

        {tools.length === 0 ? (
          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-10 text-center font-satoshi">
            <p className="text-gray-300 text-base">No tools published yet.</p>
            <p className="text-xs text-gray-500 mt-2">
              Check back soon for interactive utilities and downloadable packages.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tools.map((tool) => {
              const archives = getToolArchives(tool);
              return (
                <div
                  key={tool.slug}
                  className="bg-white/[0.04] border border-white/10 rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="text-xs uppercase tracking-wider text-[#f27b53] font-satoshi">
                        {tool.category}
                      </span>
                      <span className="text-xs text-gray-400 font-satoshi">
                        v{tool.version} · {archives.length} ZIP{archives.length === 1 ? "" : "s"} ·{" "}
                        {formatBytes(tool.zipSize)}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold text-white font-satoshi">{tool.name}</h2>
                    {tool.description && (
                      <p className="mt-2 text-sm text-gray-300 leading-relaxed font-satoshi">
                        {tool.description}
                      </p>
                    )}
                    {tool.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {tool.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-gray-300 font-satoshi"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs sm:text-sm font-satoshi">
                    <Link
                      href={`/tools/${tool.slug}`}
                      className="text-white hover:text-[#f27b53] underline decoration-white/30 hover:decoration-[#f27b53] underline-offset-4 transition-colors"
                    >
                      {tool.hasWebApp ? "Launch Tool" : "View & Download"} &rarr;
                    </Link>
                    <a
                      href={`/api/tools/${encodeURIComponent(tool.slug)}/download`}
                      download
                      className="text-gray-300 hover:text-white transition-colors"
                    >
                      {archives.length > 1 ? `Download All (${archives.length} ZIPs)` : "Download ZIP"}
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
