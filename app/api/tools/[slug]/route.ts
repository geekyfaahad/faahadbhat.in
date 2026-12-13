import { toolAccessErrorResponse } from "../../../../lib/toolsAccess";
import { NextResponse } from "next/server";
import {
  addArchivesToTool,
  changeToolPassword,
  deleteToolBySlug,
  getToolBySlug,
  getToolMetadata,
  protectExistingTool,
  removeArchiveFromTool,
  ToolAccessError,
  updateToolMetadata,
} from "../../../../lib/toolsStorage";
import { withToolArchives } from "../../../../lib/toolUploads";
import { isToolPassword, TOOL_PASSWORD_INVALID_MESSAGE } from "../../../../lib/toolPassword";
import { getToolsAdminAccess, verifyToolsAdminRequest } from "../../../../lib/toolsAdminSession";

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
      const admin = verifyToolsAdminRequest(req);
      if (!admin) {
        return NextResponse.json({ error: "Tool not found" }, { status: 404 });
      }
    }

    return NextResponse.json({ tool: getToolMetadata(tool) }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return toolAccessErrorResponse(error, "Could not complete the tool request.");
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const access = await getToolsAdminAccess(req);
    if (access.response) return access.response;

    const { slug } = await context.params;
    const formData = await req.formData();
    const updated = await withToolArchives(formData, access.user.localId, async (archives) => {
      if (!archives.length) throw new ToolAccessError("Please select at least one .zip file to add.", 400);
      const tool = await addArchivesToTool(slug, archives, formData.get("password"));
      if (!tool) throw new ToolAccessError("Tool not found.", 404);
      return tool;
    });

    return NextResponse.json({ tool: getToolMetadata(updated) });
  } catch (error) {
    return toolAccessErrorResponse(error, "Could not complete the tool request.");
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const access = await getToolsAdminAccess(req);
    if (access.response) return access.response;

    const { slug } = await context.params;
    const body = await req.json();

    if (body && (Object.hasOwn(body, "newPassword") || Object.hasOwn(body, "currentPassword"))) {
      if (!isToolPassword(body.currentPassword) || !isToolPassword(body.newPassword)) {
        return NextResponse.json({ error: TOOL_PASSWORD_INVALID_MESSAGE }, { status: 400 });
      }
      const tool = await changeToolPassword(slug, body.currentPassword, body.newPassword);
      if (!tool) return NextResponse.json({ error: "Tool not found" }, { status: 404 });
      return NextResponse.json({ tool: getToolMetadata(tool) }, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }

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
    return toolAccessErrorResponse(error, "Could not complete the tool request.");
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const access = await getToolsAdminAccess(req);
    if (access.response) return access.response;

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
    return toolAccessErrorResponse(error, "Could not complete the tool request.");
  }
}
