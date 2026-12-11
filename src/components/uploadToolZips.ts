import Uppy from "@uppy/core";
import Tus, { type TusBody } from "@uppy/tus";
import { TOOL_UPLOAD_ENDPOINT, TOOL_UPLOAD_MAX_BYTES } from "../../lib/toolUploadConfig";

export async function uploadToolZips(
  files: File[],
  onProgress: (percentage: number) => void
): Promise<string[]> {
  const uppy = new Uppy<Record<string, unknown>, TusBody>({
    id: "tool-zips",
    restrictions: { allowedFileTypes: [".zip"], maxFileSize: TOOL_UPLOAD_MAX_BYTES },
  }).use(Tus, {
    endpoint: TOOL_UPLOAD_ENDPOINT,
    chunkSize: 4 * 1024 * 1024,
    limit: 2,
    onShouldRetry(error, _attempt, _options, next) {
      const status = error.originalResponse?.getStatus();
      return status !== 401 && status !== 403 && next(error);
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
    const failed = result?.failed?.[0];
    if (failed) {
      const xhr = failed.response?.body?.xhr;
      let serverError: unknown;
      if (xhr?.responseText) {
        try {
          serverError = JSON.parse(xhr.responseText)?.error;
        } catch {
          // Tus can also return plain-text errors.
        }
      }
      if (typeof serverError === "string" && serverError) throw new Error(serverError);
      if (xhr?.status === 401 || xhr?.status === 403) {
        throw new Error("The server denied upload access. Refresh Tools Manager to check your account.");
      }
      if (xhr?.status === 413) throw new Error("The server rejected this ZIP because the upload was too large.");
    }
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
