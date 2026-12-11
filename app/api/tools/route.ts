import { NextResponse } from "next/server";
import {
  getToolMetadata,
  parseZipFilesFromFormData,
  readToolsManifest,
  sanitizeSlug,
  saveToolWithZips,
} from "../../../lib/toolsStorage";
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
    const archives = await parseZipFilesFromFormData(formData);

    if (archives.length === 0) {
      return NextResponse.json(
        { error: "Please attach at least one .zip tool file." },
        { status: 400 }
      );
    }

    const firstBaseName = archives[0].fileName.replace(/\.zip$/i, "");
    const name = String(formData.get("name") || "").trim() || firstBaseName;
    const rawSlug = String(formData.get("slug") || name);
    const slug = sanitizeSlug(rawSlug);
    if (!slug) {
      return NextResponse.json(
        { error: "Please provide a valid URL slug." },
        { status: 400 }
      );
    }

    const description = String(formData.get("description") || "").trim();
    const category = String(formData.get("category") || "Utility").trim();
    const version = String(formData.get("version") || "1.0.0").trim();
    const tagsRaw = String(formData.get("tags") || "");
    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const published = String(formData.get("published") ?? "true") !== "false";

    const record = await saveToolWithZips({
      slug,
      name,
      description,
      category,
      version,
      tags,
      published,
      password,
      archives,
    });

    return NextResponse.json({ tool: getToolMetadata(record) }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = message.includes("already exists")
      ? 409
      : message.includes("not a .zip")
      ? 400
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
