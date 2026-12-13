import { adminApi, InputError, readJson, saveArticle } from "../../../../../lib/content";

export function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminApi(req, async () => {
    const { published } = await readJson(req);
    if (typeof published !== "boolean") throw new InputError("Choose a publication status.");
    return saveArticle({ published }, (await params).id);
  });
}
