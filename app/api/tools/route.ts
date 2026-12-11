import { NextResponse } from "next/server";
import {
  readToolsManifest,
  sanitizeSlug,
  saveToolFromZip,
} from "../../../lib/toolsStorage";
import { verifyAdminRequest } from "../../../lib/verifyAdminToken";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const includeAll = searchParams.get("all") === "1";

    if (includeAll) {
      const admin = await verifyAdminRequest(req);
      if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const allTools = await readToolsManifest();
      return NextResponse.json({ tools: allTools }, { status: 200 });
    }

    const tools = (await readToolsManifest()).filter((t) => t.published);
    return NextResponse.json({ tools }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load tools", details: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await verifyAdminRequest(req);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "A .zip tool file is required." },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".zip")) {
      return NextResponse.json(
        { error: "Only .zip archives are supported." },
        { status: 400 }
      );
    }

    const name = String(formData.get("name") || "").trim() || file.name.replace(/\.zip$/i, "");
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

    const arrayBuffer = await file.arrayBuffer();
    const zipBuffer = Buffer.from(arrayBuffer);

    const record = await saveToolFromZip({
      slug,
      name,
      description,
      category,
      version,
      tags,
      published,
      zipFileName: file.name,
      zipBuffer,
    });

    return NextResponse.json({ tool: record }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = message.includes("already exists") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
