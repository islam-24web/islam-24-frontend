import type { Blocks } from "@/lib/content/blocks";
import { blocksAreEmpty } from "@/lib/content/blocks";
import { RichBlocks } from "./RichBlocks";

/** The owner's transcript, collapsed by default; omitted entirely when absent. */
export default function Transcript({ blocks, idPrefix }: { blocks: Blocks; idPrefix: string }) {
  if (blocksAreEmpty(blocks)) return null;
  return (
    <details className="r-inline-refs" style={{ display: "block", marginBlockStart: "2rem" }}>
      <summary>النص المكتوب للتسجيل</summary>
      <div className="r-reading" style={{ marginBlockStart: "1rem" }}><RichBlocks blocks={blocks} idPrefix={idPrefix} /></div>
    </details>
  );
}
