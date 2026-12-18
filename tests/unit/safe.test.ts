import { test } from "node:test";
import assert from "node:assert/strict";
import { serializeJsonForScript } from "../../lib/safe/json-ld.ts";
import { safeAnchor, safeHref } from "../../lib/safe/url.ts";

test("JSON-LD serialisation cannot close the script element", () => {
  const out = serializeJsonForScript({ name: "</script><script>alert(1)</script>", x: "a&b\u2028" });
  assert.ok(!out.includes("</script"));
  assert.ok(!out.includes("<"));
  assert.deepEqual(JSON.parse(out), { name: "</script><script>alert(1)</script>", x: "a&b\u2028" });
});

test("safeHref keeps site paths and http(s), drops everything else", () => {
  assert.equal(safeHref("/asma-allah/x#sec-1"), "/asma-allah/x#sec-1");
  assert.equal(safeHref("https://example.org/a?b=1"), "https://example.org/a?b=1");
  for (const bad of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "//evil.test/x",
    "vbscript:x", "https://u:p@example.org/", "/\\evil.test", "", null, "ftp://example.org"]) {
    assert.equal(safeHref(bad), null, String(bad));
  }
});

test("safeAnchor restricts editor anchors to a stable alphabet", () => {
  assert.equal(safeAnchor("Section-2"), "section-2");
  assert.equal(safeAnchor("قسم"), null);
  assert.equal(safeAnchor("a\"onmouseover=x"), null);
  assert.equal(safeAnchor("-x"), null);
});

import { fields } from "../../lib/content/populate.ts";
test("fields() emits top-level fields[i] without a leading bracket", () => {
  assert.deepEqual(fields("", ["slug"]), { "fields[0]": "slug" });
  assert.deepEqual(fields("populate[x]", ["slug"]), { "populate[x][fields][0]": "slug" });
});

import { countPhrase, STEPS } from "../../lib/reader/count.ts";
test("Arabic count agreement", () => {
  assert.equal(countPhrase(1, STEPS), "خطوة واحدة");
  assert.equal(countPhrase(2, STEPS), "خطوتان");
  assert.equal(countPhrase(3, STEPS), "٣ خطوات");
  assert.equal(countPhrase(10, STEPS), "١٠ خطوات");
  assert.equal(countPhrase(11, STEPS), "١١ خطوة");
  assert.equal(countPhrase(103, STEPS), "١٠٣ خطوات");
});

import { matchRank } from "../../lib/arabic/normalize.ts";
test("search rank: exact (marks included) beats normalised match", () => {
  const text = "نَصٌّ تَجْرِيبِيٌّ وَالْحَرَكَاتِ";
  assert.equal(matchRank(text, "وَالْحَرَكَاتِ"), 3);
  assert.equal(matchRank(text, "والحركات"), 2);
  assert.equal(matchRank(text, "حركات"), 1);
  assert.equal(matchRank(text, "مكتبة"), 0);
});

import { describeSite } from "../../lib/seo/describe.ts";
test("llms.txt description names only published sections", () => {
  assert.equal(describeSite({ names: false, quran: false, audio: false, video: false }), "موقع عربي لمعرفة الله.");
  assert.equal(describeSite({ names: true, quran: false, audio: false, video: true }), "موقع عربي لمعرفة الله بأسمائه الحسنى، مع مقاطع فيديو لصاحب الموقع.");
  assert.equal(describeSite({ names: true, quran: true, audio: true, video: true }), "موقع عربي لمعرفة الله بأسمائه الحسنى، وبمقاطع قرآنية يُذكر فيها، مع تسجيلات صوتية ومقاطع فيديو لصاحب الموقع.");
});

import { approvedFilter, linkTargetVisible, visibleSources } from "../../lib/content/policy.ts";
test("every link target needs its own approval (not just published)", () => {
  const passage = (approved: boolean) => ({ target: { kind: "passage" as const, ref: { documentId: "d", slug: "2-15", surah: 2, ayahStart: 15, ayahEnd: 15, heading: null, approved } } });
  assert.equal(linkTargetVisible(passage(true)), true);
  assert.equal(linkTargetVisible(passage(false)), false);
  assert.equal(linkTargetVisible(passage(false), { preview: true }), true);
  const src = (approved: boolean) => ({ documentId: "s", slug: "s", title: "t", author: null, edition: null, publisher: null, year: null, url: null, kind: null, approved });
  assert.deepEqual(visibleSources([src(true), src(false)]).length, 1);
  assert.deepEqual(approvedFilter(), { "filters[review][status][$eq]": "approved" });
  assert.deepEqual(approvedFilter({ preview: true }), {});
});
