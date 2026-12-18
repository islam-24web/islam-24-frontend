import { test } from "node:test";
import assert from "node:assert/strict";
import { legacyHtmlToBlocks, decodeEntities } from "../../lib/content/legacy-text.ts";
import { blocksToPlainText, blocksAreEmpty } from "../../lib/content/blocks.ts";

test("keeps structure as plain text and drops every tag and attribute", () => {
  const html = `<!DOCTYPE html><html><head><title>x</title></head><body>
    <h1>عنوان تجريبي</h1><p onclick="alert(1)">فقرة <a href="javascript:alert(1)">رابط</a> <strong>مهم</strong></p>
    <script>alert(1)</script><style>p{}</style><ul><li>بند ١</li><li>بند ٢</li></ul>
    <img src=x onerror=alert(1)><svg><script>alert(2)</script></svg><blockquote>اقتباس</blockquote></body></html>`;
  const blocks = legacyHtmlToBlocks(html);
  assert.deepEqual(blocks, [
    { kind: "h2", text: "عنوان تجريبي" },
    { kind: "p", text: "فقرة رابط مهم" },
    { kind: "li", text: "بند ١" },
    { kind: "li", text: "بند ٢" },
    { kind: "quote", text: "اقتباس" },
  ]);
  const all = blocks.map((b) => b.text).join(" ");
  assert.ok(!/alert|<|onerror|javascript/.test(all));
});

test("entities decode to text that React will escape", () => {
  assert.equal(decodeEntities("&lt;script&gt; &amp; &#x41;&#66; &bogus;"), "<script> & AB &bogus;");
  assert.equal(decodeEntities("&#0;&#xD800;"), "");
});

test("blocks plain text helper", () => {
  const blocks = [
    { type: "heading", level: 2, children: [{ type: "text", text: "عنوان" }] },
    { type: "list", format: "unordered", children: [{ type: "list-item", children: [{ type: "text", text: "بند" }] }] },
    { type: "paragraph", children: [{ type: "link", url: "https://example.org", children: [{ type: "text", text: "رابط" }] }] },
  ];
  assert.equal(blocksToPlainText(blocks), "عنوان\nبند\nرابط");
  assert.equal(blocksAreEmpty([{ type: "paragraph", children: [{ type: "text", text: "  " }] }]), true);
  assert.equal(blocksToPlainText("<p>x</p>"), "");
});
