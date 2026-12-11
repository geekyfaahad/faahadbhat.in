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
import { verifyToolsAdminRequest } from "../../../lib/verifyAdminToken";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get("all") === "1";

    if (includeAll) {
      const admin = await verifyToolsAdminRequest(req);
      if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const allTools = await readToolsManifest();
      return NextResponse.json({ tools: allTools.map(getToolMetadata) }, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }

    const tools = (await readToolsManifest()).filter((t) => t.published);
    return NextResponse.json({ tools: tools.map(getToolMetadata) });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load tools", details: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await verifyToolsAdminRequest(req);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const password = formData.get("password");
    if (!isToolPassword(password)) {
      return NextResponse.json({ error: TOOL_PASSWORD_INVALID_MESSAGE }, { status: 400 });
    }
    const record = await withToolArchives(formData, admin.localId, async (archives) => {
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
    const message = error instanceof Error ? error.message : String(error);
    const status = error instanceof ToolAccessError ? error.status : message.includes("already exists")
      ? 409
      : message.includes("not a .zip")
      ? 400
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
