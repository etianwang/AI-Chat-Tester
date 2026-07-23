/** 把流式/响应里的 content 安全转成纯文本，避免出现 [object Object] */
export function asText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => asText(item)).join("");
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (typeof obj.text === "string") return obj.text;
    if (typeof obj.content === "string") return obj.content;
    if (typeof obj.thinking === "string") return obj.thinking;
    if (obj.content != null) return asText(obj.content);
    if (obj.text != null) return asText(obj.text);
    return "";
  }
  return "";
}
