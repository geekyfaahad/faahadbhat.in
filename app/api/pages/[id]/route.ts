import fs from "node:fs/promises";
import { adminApi, changeContent, InputError } from "../../../../lib/content";
import { pageFile } from "../../../../lib/siteFiles";

export function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return adminApi(req, async () => {
    const { id } = await params;
    const file = pageFile(id);
    await changeContent(content => {
      if (!content.pages.some(p => p.id === id)) throw new InputError("Page not found.", 404);
      content.pages = content.pages.filter(p => p.id !== id);
    });
    await fs.rm(file, { force: true });
    return { ok: true };
  });
}
