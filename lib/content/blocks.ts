/**
 * Types and plain-text helpers for Strapi 5 "blocks" rich text (JSON, not HTML).
 * The React renderer lives in components/content/RichBlocks.tsx.
 */

export interface TextLeaf {
  type: "text";
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
}
export interface LinkNode {
  type: "link";
  url: string;
  children: InlineNode[];
}
export type InlineNode = TextLeaf | LinkNode;

export type BlockNode =
  | { type: "paragraph"; children: InlineNode[] }
  | { type: "heading"; level: number; children: InlineNode[] }
  | { type: "quote"; children: InlineNode[] }
  | { type: "list"; format: "ordered" | "unordered"; children: BlockNode[] }
  | { type: "list-item"; children: InlineNode[] }
  | { type: "code"; children: InlineNode[] }
  | { type: "image"; image?: unknown; children?: InlineNode[] };

export type Blocks = BlockNode[];

const MAX_DEPTH = 6;

export function isBlocks(value: unknown): value is Blocks {
  return Array.isArray(value) && value.every((n) => typeof n === "object" && n !== null && typeof (n as { type?: unknown }).type === "string");
}

function inlineText(nodes: unknown, depth = 0): string {
  if (!Array.isArray(nodes) || depth > MAX_DEPTH) return "";
  return nodes
    .map((n) => {
      if (!n || typeof n !== "object") return "";
      const node = n as { type?: string; text?: unknown; children?: unknown };
      if (node.type === "text") return typeof node.text === "string" ? node.text : "";
      return inlineText(node.children, depth + 1);
    })
    .join("");
}

export function blocksToPlainText(blocks: unknown, depth = 0): string {
  if (!isBlocks(blocks) || depth > MAX_DEPTH) return "";
  return blocks
    .map((b) => (b.type === "list" ? blocksToPlainText(b.children, depth + 1) : inlineText((b as { children?: unknown }).children)))
    .filter(Boolean)
    .join("\n");
}

export function blocksAreEmpty(blocks: unknown): boolean {
  return blocksToPlainText(blocks).trim().length === 0;
}
