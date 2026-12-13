import type JSZip from "jszip";
import { InputError } from "./content";

// JSZip returns a legacy stream. Stop inflation when the actual bytes hit the limit.
export function limitedEntry(entry: JSZip.JSZipObject) {
  return new Promise<Buffer>((resolve, reject) => {
    const stream = entry.nodeStream("nodebuffer");
    const chunks: Buffer[] = [];
    let size = 0;
    stream.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 32 * 1024 * 1024) {
        stream.pause();
        reject(new InputError("An asset exceeds 32 MiB.", 413));
        return;
      }
      chunks.push(chunk);
    });
    stream.on("error", reject);
    stream.on("end", () => resolve(Buffer.concat(chunks)));
  });
}
