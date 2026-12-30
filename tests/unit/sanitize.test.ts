import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeArticleBody } from "../../lib/article/sanitize.ts";

const JSON_TEXT = '{"@context": "https://schema.org", "@graph": [{"@type": "Article", "headline": "x"}]}';

test("schema left as a script is removed", () => {
  assert.equal(sanitizeArticleBody(`<p>نص</p><script type="application/ld+json">${JSON_TEXT}</script>`), "<p>نص</p>");
});

test("schema turned into a paragraph by the editor is removed", () => {
  for (const json of [
    JSON_TEXT,
    JSON_TEXT.replaceAll('"', "&quot;"),
    `&nbsp;${JSON_TEXT.replace("{", "{<br>")}`,
    JSON_TEXT.replace("https://schema.org", '<a href="https://schema.org">https://schema.org</a>'),
  ]) {
    assert.equal(sanitizeArticleBody(`<ul><li>أ</li></ul><p dir="ltr">${json}</p><p>بعده</p>`), "<ul><li>أ</li></ul><p>بعده</p>");
  }
});

test("normal text is not touched", () => {
  const html = '<p>قال {تعالى}</p><p>@context كلمة</p><p>شرح "@context" في الكود</p><p>{"name": "x"}</p>';
  assert.equal(sanitizeArticleBody(html), html);
});
