import { handleToolUpload } from "../../../../lib/toolUploads";
import { getToolsAdminAccess } from "../../../../lib/toolsAdminSession";

export const runtime = "nodejs";

async function upload(req: Request) {
  const access = getToolsAdminAccess(req);
  if (access.response) return access.response;
  return handleToolUpload(req, access.user.localId);
}

export { upload as POST, upload as HEAD, upload as PATCH, upload as OPTIONS };
