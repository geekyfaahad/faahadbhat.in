import { LockKeyhole, Download } from "lucide-react";
import Link from "next/link";
import { ToolDownloadButton } from "./ToolAccess";
import { getToolArchives, type ToolRecord } from "../../lib/toolsStorage";

export function ToolListing({tool,detail=false}:{tool:ToolRecord;detail?:boolean}) {
  const archives = getToolArchives(tool);
  const Title = detail ? "h1" : "h2";
  return <section className="tool-row between">
    <div>
      <div className="place"><LockKeyhole size={15}/>{tool.category} · v{tool.version} · {archives.length} ZIP{archives.length===1?"":"s"} · {(tool.zipSize/1048576).toFixed(2)} MB</div>
      <Title>{detail ? tool.name : <Link href={"/tools/"+tool.slug}>{tool.name}</Link>}</Title>
      {tool.description && <p>{tool.description}</p>}
    </div>
    {tool.encryption ? <ToolDownloadButton slug={tool.slug} className="pill">
      Download All <Download size={17}/>
    </ToolDownloadButton> : <span>Downloads unavailable</span>}
  </section>;
}
