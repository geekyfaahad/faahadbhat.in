import { adminApi, readContent, readJson, saveArticle } from "../../../lib/content";

export function GET(req: Request) {
  return adminApi(req, async () => ({ posts: (await readContent()).posts }));
}

export function POST(req: Request) {
  return adminApi(req, async () => saveArticle(await readJson(req)), 201);
}
