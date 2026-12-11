import Uppy from "@uppy/core";
import Tus from "@uppy/tus";
import { TOOL_UPLOAD_ENDPOINT, TOOL_UPLOAD_MAX_BYTES } from "../../lib/toolUploadConfig";

export async function uploadToolZips(
  files: File[],
  getToken: () => Promise<string>,
  onProgress: (percentage: number) => void
): Promise<string[]> {
  const uppy = new Uppy({
    id: "tool-zips",
    restrictions: { allowedFileTypes: [".zip"], maxFileSize: TOOL_UPLOAD_MAX_BYTES },
  }).use(Tus, {
    endpoint: TOOL_UPLOAD_ENDPOINT,
    chunkSize: 4 * 1024 * 1024,
    limit: 2,
    async onBeforeRequest(request) {
      request.setHeader("Authorization", `Bearer ${await getToken()}`);
    },
  });
  const totalBytes = files.reduce((total, file) => total + file.size, 0);
  const sentBytes = new Map<string, number>();
  uppy.on("upload-progress", (file, progress) => {
    if (!file || !totalBytes) return;
    sentBytes.set(file.id, Math.min(file.size ?? 0, progress.bytesUploaded));
    const sent = [...sentBytes.values()].reduce((total, bytes) => total + bytes, 0);
    onProgress(Math.floor(100 * sent / totalBytes));
  });

  try {
    const ids = files.map((file) => uppy.addFile({
      name: file.name, type: file.type, data: file, source: "Tools Manager",
    }));
    const result = await uppy.upload();
    const completed = new Map(result?.successful?.map((file) => [file.id, file.uploadURL]));
    return ids.map((id) => {
      const url = completed.get(id);
      if (!url) throw new Error("ZIP upload interrupted. Submit again to resume.");
      const uploadId = new URL(url, location.href).pathname.split("/").pop();
      if (!uploadId || !/^[a-f0-9]{32}$/.test(uploadId)) {
        throw new Error("The upload server returned an invalid ZIP reference.");
      }
      return uploadId;
    });
  } finally {
    uppy.destroy();
  }
}
