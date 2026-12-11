import { handleToolUpload } from "../../../../lib/toolUploads";
import { verifyToolsAdminRequest } from "../../../../lib/verifyAdminToken";

export const runtime = "nodejs";

async function upload(req: Request) {
  const admin = await verifyToolsAdminRequest(req);
  if (!admin) return new Response(null, { status: 401 });
  return handleToolUpload(req, admin.localId);
}

export { upload as POST, upload as HEAD, upload as PATCH, upload as OPTIONS };
