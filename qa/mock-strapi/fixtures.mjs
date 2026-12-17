// QA-ONLY fixtures for the local mock Strapi. Never imported by the app, never
// sent to a CMS. Every label is neutral and clearly marked as test data; no
// sacred text, Names, commentary, sources or real third-party media.
// Marks are tested with ordinary non-religious words.

// Same normaliser the app and the CMS use, so search behaves like production.
import { normalizeArabic } from "../../lib/arabic/normalize.ts";

export const QA_MARKER = "تجريبي";
const ORIGIN = process.env.MOCK_ORIGIN || "http://127.0.0.1:1338";
const now = "2026-12-01T09:00:00.000Z";
const later = "2026-12-10T09:00:00.000Z";
const approved = { status: "approved" };

const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const pad = (n) => String(n).padStart(2, "0");
const para = (text) => ({ type: "paragraph", children: [{ type: "text", text }] });
const LONG_TITLE = "عنوان تجريبي طويل لاختبار التفاف السطر في العناوين والقوائم على الشاشات الضيقة جدًا";
const MARKED = "الْمَكْتَبَةُ الْعَامَّةُ مَفْتُوحَةٌ لِلْقِرَاءَةِ فِي الصَّبَاحِ";
const BODY = [
  "فقرة تجريبية أولى لقياس طول السطر وارتفاعه في عمود القراءة، تتضمن رقمًا مرجعيًا (٢:١٥) ورمزًا لاتينيًا ABC-12 لاختبار العزل ثنائي الاتجاه.",
  `جملة مشكولة لاختبار الحركات: ${MARKED}.`,
  "فقرة تجريبية ثالثة أطول قليلًا من غيرها حتى يظهر التفاف الأسطر بوضوح على الهاتف، ويُختبر معها تباعد الأسطر والهوامش وموضع المراجع المصاحبة لهذا القسم.",
];

function media(path, mime, extra = {}) {
  return { url: `${ORIGIN}/uploads/${path}`, mime, size: 1000, ...extra };
}

export function populated() {
  const sources = [1, 2, 3].map((i) => ({
    documentId: `src-${pad(i)}`, slug: `qa-source-${pad(i)}`, title: `مصدر تجريبي ${ar(pad(i))}`,
    author: "مؤلف تجريبي", edition: i === 1 ? "طبعة تجريبية" : null, publisher: "ناشر تجريبي",
    year: "٢٠٢٦", url: i === 3 ? null : `https://example.org/qa-source-${pad(i)}`, kind: "book",
    review: i === 3 ? { status: "draft" } : approved, publishedAt: now, updatedAt: now,
  }));

  const passages = [
    { surah: 2, ayahStart: 15, ayahEnd: 15, heading: "مقطع تجريبي ٠١ — اختبار الخط", arabicText: "نَصٌّ تَجْرِيبِيٌّ مُشَكَّلٌ لِاخْتِبَارِ الْخَطِّ وَالْحَرَكَاتِ، وَلَيْسَ آيَةً وَلَا اقْتِبَاسًا.", textEdition: "src-01" },
    { surah: 3, ayahStart: 4, ayahEnd: 6, heading: "مقطع تجريبي ٠٢ — إحالة بلا نص", arabicText: null, textEdition: null },
    { surah: 10, ayahStart: 2, ayahEnd: 2, heading: LONG_TITLE, arabicText: "نص تجريبي بلا طبعة محددة، يجب ألا يظهر للقارئ.", textEdition: null },
  ].map((p, i) => ({
    documentId: `psg-${pad(i + 1)}`, slug: p.ayahEnd === p.ayahStart ? `${p.surah}-${p.ayahStart}` : `${p.surah}-${p.ayahStart}-${p.ayahEnd}`,
    ...p, textEdition: p.textEdition ? { $ref: "reference-sources", id: p.textEdition } : null,
    editorialNote: [para("ملاحظة تحريرية تجريبية منفصلة عن النص، تُعرض بخط القراءة العادي.")],
    sources: [{ $ref: "reference-sources", id: "src-02" }],
    links: i === 0 ? [
      { relationType: "recording", label: "فصل تجريبي ٢", startSeconds: 20, audio: { $ref: "audio-recordings", id: "aud-01" } },
      { relationType: "explains", label: "مقالة تجريبية", article: { $ref: "articles", id: "art-01" } },
    ] : [],
    searchText: normalizeArabic([p.heading, p.arabicText, "ملاحظة تحريرية تجريبية منفصلة عن النص"].filter(Boolean).join(" ")), review: approved, publishedAt: now, updatedAt: later,
  }));

  const chapters = [
    { title: "فصل تجريبي ١ — البداية", startSeconds: 0, anchor: "ch-1" },
    { title: "فصل تجريبي ٢ — المنتصف", startSeconds: 20, anchor: "ch-2" },
    { title: "فصل تجريبي ٣ — الخاتمة", startSeconds: 40, anchor: "ch-3" },
  ];

  const audio = [
    { documentId: "aud-01", slug: "qa-audio-01", title: "تسجيل تجريبي ٠١", file: media("qa-tone-60s.wav", "audio/wav"), durationSeconds: 60, chapters },
    { documentId: "aud-02", slug: "qa-audio-02", title: "تسجيل تجريبي ٠٢ — بلا ملف", file: null, durationSeconds: null, chapters: [] },
    { documentId: "aud-03", slug: "qa-audio-03", title: "تسجيل تجريبي ٠٣ — ملف غير متاح", file: media("missing-file.mp3", "audio/mpeg"), durationSeconds: 120, chapters: [] },
  ].map((a) => ({
    ...a, recordedAt: "2026-11-20", summary: "وصف تجريبي قصير للتسجيل.", transcript: [para("نص مكتوب تجريبي للتسجيل الصوتي.")],
    series: { slug: "qa-series-01", title: "سلسلة تجريبية ٠١" }, links: [], sources: [{ $ref: "reference-sources", id: "src-01" }],
    searchText: `تسجيل تجريبي ${a.slug}`, review: approved, publishedAt: now, updatedAt: now,
  }));

  const videos = [
    { documentId: "vid-01", slug: "qa-video-01", title: "فيديو تجريبي ٠١", youtubeId: "QAtest00001", poster: media("qa-poster.svg", "image/svg+xml", { width: 1280, height: 720 }), durationSeconds: 300, chapters: [
      { title: "فصل تجريبي ١", startSeconds: 0, anchor: "v-ch-1" }, { title: "فصل تجريبي ٢", startSeconds: 95, anchor: "v-ch-2" },
    ] },
    { documentId: "vid-02", slug: "qa-video-02", title: LONG_TITLE, youtubeId: "QAtest00002", poster: null, durationSeconds: null, chapters: [] },
  ].map((v) => ({
    ...v, originalDate: "2026-10-01", summary: "ملخص تجريبي قصير يكتبه المالك.", transcript: [para("نص مكتوب تجريبي للفيديو.")],
    captions: null, series: null, links: [{ relationType: "explains", label: "مقطع تجريبي ٠١", passage: { $ref: "quran-passages", id: "psg-01" } }],
    sources: [], searchText: `فيديو تجريبي ${v.slug}`, review: approved, publishedAt: now, updatedAt: now,
  }));

  const articles = [
    { documentId: "art-01", slug: "qa-article-01", title: LONG_TITLE, review: approved },
    { documentId: "art-02", slug: "qa-article-02", title: "مقالة قديمة تجريبية غير معتمدة", review: null },
  ].map((a) => ({
    ...a, excerpt: "مقتطف تجريبي.", quickAnswer: null,
    content: `<h2>قسم تجريبي أول</h2><p>${BODY[0]}</p><h2>قسم تجريبي ثانٍ</h2><p>${BODY[1]}</p><ul><li>بند تجريبي</li></ul>`,
    featured_image: null, category: null, author_name: "كاتب تجريبي", author_image: null, is_featured: false,
    published_date: "2026-11-01", reading_time: 3, seo: null, faqs: [], sources: [],
    searchText: `مقاله تجريبيه ${a.slug}`, publishedAt: now, updatedAt: now, createdAt: now,
  }));

  const sections = [
    { anchor: "sec-1", heading: "قسم تجريبي ١", body: [para(BODY[0]), para(BODY[1])] },
    { anchor: "sec-2", heading: "قسم تجريبي ٢", body: [para(BODY[2]), para(BODY[0])] },
    { anchor: "sec-3", heading: LONG_TITLE, body: [para(BODY[1]), para(BODY[2])] },
  ];

  const names = Array.from({ length: 6 }, (_, k) => {
    const i = k + 1;
    const isApproved = i <= 3;
    return {
      documentId: `name-${pad(i)}`, slug: `qa-name-${pad(i)}`, number: i, arabic: `اسم تجريبي ${ar(pad(i))}`,
      transliteration: `QA-${pad(i)}`, rootLetters: null,
      quickAnswer: i === 1 ? "إجابة موجزة تجريبية يكتبها المالك، تظهر أعلى الصفحة وتُستخدم وصفًا للصفحة." : null,
      body: i === 4 ? `<h2>عنوان قديم تجريبي</h2><p>${BODY[0]} <a href="javascript:alert(1)">رابط</a></p><script>alert(1)</script><p>${BODY[2]}</p>` : null,
      sections: i === 1 ? sections : [],
      marginLinks: i === 1 ? [
        { relationType: "direct_occurrence", label: "ورود مباشر — تجريبي", sectionId: "sec-1", passage: { $ref: "quran-passages", id: "psg-01" } },
        { relationType: "source", label: null, sectionId: "sec-1", source: { $ref: "reference-sources", id: "src-01" } },
        { relationType: "recording", label: "فصل تجريبي ٢", sectionId: "sec-2", startSeconds: 20, audio: { $ref: "audio-recordings", id: "aud-01" } },
        { relationType: "editorial_association", label: "ارتباط تحريري — تجريبي", sectionId: "sec-2", passage: { $ref: "quran-passages", id: "psg-02" } },
        { relationType: "explains", label: null, sectionId: "sec-2", article: { $ref: "articles", id: "art-01" } },
        { relationType: "explains", label: "يجب ألا يظهر: مقالة غير معتمدة", sectionId: "sec-2", article: { $ref: "articles", id: "art-02" } },
        { relationType: "recording", label: "فصل فيديو تجريبي", sectionId: "sec-3", startSeconds: 95, video: { $ref: "videos", id: "vid-01" } },
        { relationType: "editorial_association", label: null, sectionId: "sec-3", name: { $ref: "divine-names", id: "name-02" } },
        { relationType: "editorial_association", label: "يجب ألا يظهر: اسم غير معتمد", sectionId: "sec-3", name: { $ref: "divine-names", id: "name-04" } },
        { relationType: "editorial_association", label: "يجب ألا يظهر: مسودة", sectionId: "sec-3", journey: { $ref: "journeys", id: "jr-draft" } },
      ] : i === 4 ? [
        { relationType: "editorial_association", label: "يجب ألا يظهر: أصل غير معتمد", sectionId: "sec-1", passage: { $ref: "quran-passages", id: "psg-01" } },
      ] : [],
      nextStep: i === 1 ? { relationType: "next_step", label: "تابع الرحلة التجريبية", journey: { $ref: "journeys", id: "jr-01" } } : null,
      faqs: i === 1 ? [{ id: 1, question: "سؤال تجريبي ١؟", answer: "إجابة تجريبية ١." }] : [],
      sources: [], featuredImage: null, audio: null, lastReviewedAt: i === 1 ? "2026-12-05" : null,
      seo: null, review: isApproved ? approved : null, publishedAt: now, updatedAt: later,
    };
  });

  const journeys = [
    {
      documentId: "jr-01", slug: "qa-journey-01", title: "رحلة تجريبية ٠١", intro: "مقدمة تجريبية قصيرة للرحلة.",
      steps: [
        { title: "الخطوة التجريبية ١", note: "ملاحظة تجريبية", targetAnchor: "sec-1", name: { $ref: "divine-names", id: "name-01" } },
        { title: null, note: null, passage: { $ref: "quran-passages", id: "psg-01" } },
        { title: "استمع إلى الفصل الثاني", note: null, startSeconds: 20, audio: { $ref: "audio-recordings", id: "aud-01" } },
        { title: null, note: null, video: { $ref: "videos", id: "vid-01" } },
        { title: null, note: null, article: { $ref: "articles", id: "art-01" } },
        { title: "يجب ألا يظهر", note: null, article: { $ref: "articles", id: "art-02" } },
      ],
      ending: [para("خاتمة تجريبية للرحلة.")], review: approved, publishedAt: now, updatedAt: now,
    },
    { documentId: "jr-draft", slug: "qa-journey-draft", title: "مسودة تجريبية لا يجب أن تظهر", intro: null, steps: [], ending: [], review: { status: "in_review" }, publishedAt: null, updatedAt: now },
  ];

  const home = {
    documentId: "home", title: "إسلام 24", intro: "مقدمة تجريبية قصيرة يكتبها المالك لتعريف القارئ بما يمكنه استكشافه.",
    startingPoint: { relationType: "next_step", label: "ابدأ من هنا — عنصر تجريبي", name: { $ref: "divine-names", id: "name-01" } },
    journey: { $ref: "journeys", id: "jr-01" },
    sequence: [
      { relationType: "editorial_association", label: null, passage: { $ref: "quran-passages", id: "psg-01" } },
      { relationType: "recording", label: null, startSeconds: 20, audio: { $ref: "audio-recordings", id: "aud-01" } },
      { relationType: "recording", label: null, video: { $ref: "videos", id: "vid-01" } },
      { relationType: "explains", label: null, article: { $ref: "articles", id: "art-01" } },
      { relationType: "explains", label: "يجب ألا يظهر", article: { $ref: "articles", id: "art-02" } },
    ],
    seo: null, review: approved, publishedAt: now, updatedAt: later,
  };

  const pages = [
    ["about", "عن الموقع — صفحة تجريبية"], ["contact", "تواصل — صفحة تجريبية"], ["privacy", "الخصوصية — صفحة تجريبية"],
  ].map(([slug, title], i) => ({
    documentId: `page-${slug}`, id: i + 1, slug, title, seo: null, publishedAt: now, updatedAt: now, createdAt: now,
    content: [{ id: 1, __component: "blocks.text-block", heading: title, content: `<p>${BODY[0]}</p>` }],
  }));

  return {
    "reference-sources": sources, "quran-passages": passages, "audio-recordings": audio, videos, articles,
    "divine-names": names, journeys, "quran-surahs": [], pages, categories: [],
    single: { "reading-home": home, navigation: null, footer: null, homepage: null },
  };
}

export function empty() {
  return {
    "reference-sources": [], "quran-passages": [], "audio-recordings": [], videos: [], articles: [],
    "divine-names": [], journeys: [], "quran-surahs": [], pages: [], categories: [],
    single: { "reading-home": null, navigation: null, footer: null, homepage: null },
  };
}

export function one() {
  const base = populated();
  const name = { ...base["divine-names"][0], marginLinks: [], nextStep: null };
  return {
    ...empty(),
    "divine-names": [name],
    single: {
      ...empty().single,
      "reading-home": {
        ...base.single["reading-home"], journey: null, sequence: [],
        startingPoint: { relationType: "next_step", label: null, name: { $ref: "divine-names", id: name.documentId } },
      },
    },
  };
}

/** Large synthetic collections for growth tests (counts via env, bounded). */
export function many() {
  const base = populated();
  const P = Number(process.env.MANY_PASSAGES || 6000);
  const M = Number(process.env.MANY_MEDIA || 1500);
  const passages = [];
  for (let i = 0; i < P; i++) {
    const surah = (i % 114) + 1; const ayah = Math.floor(i / 114) + 1;
    passages.push({ ...base["quran-passages"][1], documentId: `psg-m${i}`, slug: `${surah}-${ayah}`, surah, ayahStart: ayah, ayahEnd: ayah, heading: `عنصر تجريبي ${ar(i + 1)}`, searchText: `عنصر تجريبي ${i + 1}` });
  }
  const audio = Array.from({ length: M }, (_, i) => ({ ...base["audio-recordings"][0], documentId: `aud-m${i}`, slug: `qa-audio-m${i}`, title: `تسجيل تجريبي ${ar(i + 1)}` }));
  const videos = Array.from({ length: M }, (_, i) => ({ ...base.videos[0], documentId: `vid-m${i}`, slug: `qa-video-m${i}`, title: `فيديو تجريبي ${ar(i + 1)}` }));
  const names = Array.from({ length: 99 }, (_, k) => ({ ...base["divine-names"][k % 3], documentId: `name-m${k}`, slug: `qa-name-m${pad(k + 1)}`, number: k + 1, arabic: `اسم تجريبي ${ar(k + 1)}`, marginLinks: [], nextStep: null }));
  names[0] = { ...base["divine-names"][0], documentId: "name-01" };
  return {
    ...base,
    "quran-passages": [...base["quran-passages"], ...passages],
    "audio-recordings": [...base["audio-recordings"], ...audio],
    videos: [...base.videos, ...videos],
    "divine-names": [...names, ...base["divine-names"].slice(1)],
  };
}

export const SETS = { populated, empty, one, many };
