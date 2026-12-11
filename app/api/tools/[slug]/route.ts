import { NextResponse } from "next/server";
import {
  addArchivesToTool,
  deleteToolBySlug,
  getToolBySlug,
  getToolMetadata,
  parseZipFilesFromFormData,
  protectExistingTool,
  removeArchiveFromTool,
  ToolAccessError,
  updateToolMetadata,
} from "../../../../lib/toolsStorage";
import { isToolPassword, TOOL_PASSWORD_INVALID_MESSAGE } from "../../../../lib/toolPassword";
import { verifyToolsAdminRequest } from "../../../../lib/verifyAdminToken";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const tool = await getToolBySlug(slug);
    if (!tool) {
      return NextResponse.json({ error: "Tool not found" }, { status: 404 });
    }

    if (!tool.published) {
      const admin = await verifyToolsAdminRequest(req);
      if (!admin) {
        return NextResponse.json({ error: "Tool not found" }, { status: 404 });
      }
    }

    return NextResponse.json({ tool: getToolMetadata(tool) }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load tool", details: String(error) },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const admin = await verifyToolsAdminRequest(req);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await context.params;
    const formData = await req.formData();
    const archives = await parseZipFilesFromFormData(formData);
    if (archives.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one .zip file to add." },
        { status: 400 }
      );
    }

    const updated = await addArchivesToTool(slug, archives, formData.get("password"));
    if (!updated) {
      return NextResponse.json({ error: "Tool not found" }, { status: 404 });
    }

    return NextResponse.json({ tool: getToolMetadata(updated) });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: error instanceof ToolAccessError ? error.status : 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const admin = await verifyToolsAdminRequest(req);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await context.params;
    const body = await req.json();

    if (body && Object.hasOwn(body, "password")) {
      if (!isToolPassword(body.password)) {
        return NextResponse.json({ error: TOOL_PASSWORD_INVALID_MESSAGE }, { status: 400 });
      }
      const protectedTool = await protectExistingTool(slug, body.password);
      if (!protectedTool) return NextResponse.json({ error: "Tool not found" }, { status: 404 });
      return NextResponse.json({ tool: getToolMetadata(protectedTool) });
    }

    const updates: Record<string, unknown> = {};
    if (typeof body.name === "string") updates.name = body.name.trim();
    if (typeof body.description === "string") updates.description = body.description.trim();
    if (typeof body.category === "string") updates.category = body.category.trim();
    if (typeof body.version === "string") updates.version = body.version.trim();
    if (Array.isArray(body.tags)) {
      updates.tags = body.tags.map((t: unknown) => String(t).trim()).filter(Boolean);
    }
    if (typeof body.published === "boolean") updates.published = body.published;

    const updated = await updateToolMetadata(slug, updates);
    if (!updated) {
      return NextResponse.json({ error: "Tool not found" }, { status: 404 });
    }

    return NextResponse.json({ tool: getToolMetadata(updated) });
  } catch (error) {
    if (error instanceof ToolAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Failed to update tool", details: String(error) },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const admin = await verifyToolsAdminRequest(req);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await context.params;
    const { searchParams } = new URL(req.url);
    const archiveParam = searchParams.get("archive");

    if (archiveParam) {
      const updated = await removeArchiveFromTool(slug, archiveParam);
      if (!updated) {
        return NextResponse.json({ error: "Tool not found" }, { status: 404 });
      }
      return NextResponse.json({ ok: true, tool: getToolMetadata(updated) }, { status: 200 });
    }

    const deleted = await deleteToolBySlug(slug);
    if (!deleted) {
      return NextResponse.json({ error: "Tool not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, slug }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: error instanceof ToolAccessError ? error.status : 400 });
  }
}
