export const TOOL_PASSWORD_MIN_LENGTH = 16;
export const TOOL_PASSWORD_MAX_LENGTH = 128;
export const TOOL_PASSWORD_LENGTH_MESSAGE =
  `Use a tool password of ${TOOL_PASSWORD_MIN_LENGTH}–${TOOL_PASSWORD_MAX_LENGTH} characters.`;

export function isToolPassword(value: unknown): value is string {
  return typeof value === "string" &&
    value.trim().length >= TOOL_PASSWORD_MIN_LENGTH &&
    value.length <= TOOL_PASSWORD_MAX_LENGTH;
}
