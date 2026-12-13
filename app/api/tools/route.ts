import { toolStorageStatus } from "../../../lib/toolPersistence";
import { toolAccessErrorResponse } from "../../../lib/toolsAccess";
import { NextResponse } from "next/server";
import {
  getToolMetadata,
  readToolsManifest,
  sanitizeSlug,
  saveToolWithZips,
  ToolAccessError,
} from "../../../lib/toolsStorage";
import { withToolArchives } from "../../../lib/toolUploads";
import { isToolPassword, TOOL_PASSWORD_INVALID_MESSAGE } from "../../../lib/toolPassword";
import { getToolsAdminAccess } from "../../../lib/toolsAdminSession";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get("all") === "1";

    if (includeAll) {
      const access = await getToolsAdminAccess(req);
      if (access.response) return access.response;
      const allTools = await readToolsManifest();
      return NextResponse.json({ tools: allTools.map(getToolMetadata), storage: await toolStorageStatus() }, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }

    const tools = (await readToolsManifest()).filter((t) => t.published);
    return NextResponse.json({ tools: tools.map(getToolMetadata) });
  } catch (error) {
    return toolAccessErrorResponse(error, "Could not complete the tool request.");
  }
}

export async function POST(req: Request) {
  try {
    const access = await getToolsAdminAccess(req);
    if (access.response) return access.response;

    const formData = await req.formData();
    const password = formData.get("password");
    if (!isToolPassword(password)) {
      return NextResponse.json({ error: TOOL_PASSWORD_INVALID_MESSAGE }, { status: 400 });
    }
    const record = await withToolArchives(formData, access.user.localId, async (archives) => {
      if (!archives.length) throw new ToolAccessError("Please attach at least one .zip tool file.", 400);

      const name = String(formData.get("name") || "").trim() || archives[0].fileName.replace(/\.zip$/i, "");
      const slug = sanitizeSlug(String(formData.get("slug") || name));
      if (!slug) throw new ToolAccessError("Please provide a valid URL slug.", 400);
      return saveToolWithZips({
        slug,
        name,
        description: String(formData.get("description") || "").trim(),
        category: String(formData.get("category") || "Utility").trim(),
        version: String(formData.get("version") || "1.0.0").trim(),
        tags: String(formData.get("tags") || "").split(",").map((tag) => tag.trim()).filter(Boolean),
        published: String(formData.get("published") ?? "true") !== "false",
        password,
        archives,
      });
    });

    return NextResponse.json({ tool: getToolMetadata(record) }, { status: 201 });
  } catch (error) {
    return toolAccessErrorResponse(error, "Could not complete the tool request.");
  }
}
