import type { SchemaNode } from "./core";

/**
 * Extra schema an editor pasted into the SEO component's `structured_data`
 * JSON field in Strapi. Accepts a single node, an array of nodes, or a full
 * `{ "@context", "@graph" }` document. Anything that isn't an object with a
 * string `@type` is dropped, so a malformed paste can never break the page;
 * the page's own generated schema is always emitted alongside it.
 */
export function cmsSchemaNodes(raw: unknown): SchemaNode[] {
  if (!raw) return [];
  let value: unknown = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return [];
    }
  }
  const list: unknown[] = Array.isArray(value)
    ? value
    : isObject(value) && Array.isArray(value["@graph"])
      ? (value["@graph"] as unknown[])
      : [value];

  return list.filter(isNode).map((node) => {
    const { "@context": _context, ...rest } = node;
    return rest as SchemaNode;
  });
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isNode(v: unknown): v is Record<string, unknown> {
  return isObject(v) && typeof v["@type"] === "string" && v["@type"].length > 0;
}
