import { adminApi, cleanHtml, field, readJson } from "../../../../lib/content";
export function POST(req: Request) {
  return adminApi(req, async () => ({ html: cleanHtml(field((await readJson(req)).content, "post", 400000)) }));
}
