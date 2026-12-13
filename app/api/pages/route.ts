import { adminApi, readContent } from "../../../lib/content";
import { createPage } from "../../../lib/siteFiles";

export function GET(req: Request) {
  return adminApi(req, async () => ({ pages: (await readContent()).pages }));
}

export function POST(req: Request) {
  return adminApi(req, () => createPage(req), 201);
}
