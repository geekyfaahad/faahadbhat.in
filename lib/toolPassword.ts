export const TOOL_PASSWORD_REQUEST_MAX_BYTES = 64 * 1024;
export const TOOL_PASSWORD_INVALID_MESSAGE =
  "Enter a non-blank tool password that fits in a 64 KiB request.";

export function isToolPassword(value: unknown): value is string {
  return typeof value === "string" &&
    value.length <= TOOL_PASSWORD_REQUEST_MAX_BYTES &&
    value.trim().length > 0 &&
    new TextEncoder().encode(JSON.stringify({ password: value })).byteLength <= TOOL_PASSWORD_REQUEST_MAX_BYTES;
}
