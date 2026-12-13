import { adminApi, changeContent, InputError, readJson, saveArticle } from "../../../../lib/content";

type Context = { params: Promise<{ id: string }> };

export function PATCH(req: Request, { params }: Context) {
  return adminApi(req, async () => saveArticle(await readJson(req), (await params).id));
}

export function DELETE(req: Request, { params }: Context) {
  return adminApi(req, async () => {
    const { id } = await params;
    return changeContent(({ posts }) => {
      const index = posts.findIndex(post => post.id === id);
      if (index < 0) throw new InputError("Post not found.", 404);
      posts.splice(index, 1);
      return { ok: true };
    });
  });
}
