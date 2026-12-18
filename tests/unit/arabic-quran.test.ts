import { test } from "node:test";
import assert from "node:assert/strict";
import { matchRank, normalizeArabic, stripArabicMarks } from "../../lib/arabic/normalize.ts";
import { parseQuranRef, parseQuranRefSlug, quranRefLabel, quranRefSlug, validateQuranRef } from "../../lib/quran/reference.ts";

// Ordinary, non-religious test words (brief: test marks with nonreligious text).
const WITH_MARKS = "ال\u0652م\u064eك\u0652ت\u064eب\u064eة\u064f";
const PLAIN = "المكتبة";

test("normalisation ignores marks, tatweel and letter variants", () => {
  assert.equal(stripArabicMarks(WITH_MARKS), PLAIN);
  assert.equal(normalizeArabic("المـــكتبة"), normalizeArabic(PLAIN));
  assert.equal(normalizeArabic("أحمر إلى آخر"), normalizeArabic("احمر الي اخر"));
  assert.equal(normalizeArabic("٢٥٥"), "255");
});

test("exact verbatim matches rank above normalised ones", () => {
  assert.equal(matchRank(WITH_MARKS, WITH_MARKS), 3);
  assert.equal(matchRank(WITH_MARKS, PLAIN), 2);
  assert.equal(matchRank("زيارة المكتبة العامة", "كتبه"), 1);
  assert.equal(matchRank(PLAIN, "حديقة"), 0);
});

test("reference parsing validates structure only", () => {
  assert.deepEqual(parseQuranRef("2:255"), { surah: 2, ayahStart: 255, ayahEnd: 255 });
  assert.deepEqual(parseQuranRef("٢:٢٥٥-٢٥٧"), { surah: 2, ayahStart: 255, ayahEnd: 257 });
  assert.equal(parseQuranRef("115:1"), null);
  assert.equal(parseQuranRef("2:0"), null);
  assert.equal(parseQuranRef("2:10-5"), null);
  assert.equal(parseQuranRef("hello"), null);
  assert.deepEqual(validateQuranRef({ surah: 1, ayahStart: 1, ayahEnd: 9 }, { number: 1, ayahCount: 7 }), { ok: false, reason: "range" });
  assert.deepEqual(validateQuranRef({ surah: 1, ayahStart: 1, ayahEnd: 9 }), { ok: true });
});

test("slugs and labels round-trip", () => {
  const ref = { surah: 3, ayahStart: 18, ayahEnd: 19 };
  assert.equal(quranRefSlug(ref), "3-18-19");
  assert.deepEqual(parseQuranRefSlug("3-18-19"), ref);
  assert.equal(parseQuranRefSlug("3-18-x"), null);
  assert.equal(quranRefLabel(ref), "٣:١٨–١٩");
});
