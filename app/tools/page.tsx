import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Site, Intro } from "../../src/components/Site";
import { ToolListing } from "../../src/components/ToolListing";
import { readToolsManifest } from "../../lib/toolsStorage";
import { PageNotes } from "../../src/components/PageNotes";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Tools and downloads",
  description: "Browse Faahad Bhat’s downloadable tools. Check bundle versions, sizes and included files, then open your password-protected ZIP archive.",
  alternates: { canonical: "/tools" },
};

export default async function ToolsPage() {
  const tools = (await readToolsManifest()).filter(t => t.published);
  return <Site>
    <Intro title="Tools">Developer utilities and downloadable ZIP bundles. Use the password I shared with you to download and extract a bundle.</Intro>
    {tools.length ? tools.map(tool => <ToolListing key={tool.slug} tool={tool}/>) :
      <div className="panel stack"><h2>No bundles available right now.</h2>
        <Link className="text-link" href="/work">Explore my projects <ArrowUpRight size={17}/></Link>
      </div>}
    <PageNotes sections={[
      ["Choose a bundle", "Select a tool name to see its file list before you download. Match the name and version with the release you were sent. The size beside the tool is the combined size of the listed archives. If you are on a limited connection, use it to decide whether to wait for Wi-Fi."],
      ["Open your download", <>
        <p>Choose Download All and enter the password for that tool. Wait for the browser to finish saving the file before opening it. Move the download into its own folder so you can tell this release apart from any older copies.</p>
        <p>Open the archive with an extractor that supports AES-encrypted ZIP files. When asked, enter the same password again. A single download contains package.zip. For several files, open bundle.zip to find the individual archives listed on the tool page.</p>
      </>],
      ["Troubleshooting", <p>If the browser rejects the password, check the tool name and look for extra spaces when pasting. If the download finishes but the archive will not open, check your extractor’s encryption support. For a missing file or access question, <Link href="/contact">send me the tool name</Link>, version and the exact message you saw. Keep the password out of your message.</p>],
    ]}/>
  </Site>;
}
