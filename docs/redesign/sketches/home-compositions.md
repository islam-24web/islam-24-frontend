# Home: two compositions

Both use only owner content (`reading-home` single type) plus structural UI copy.
Anything missing is omitted; nothing is invented to fill space.

## A — "Opening page" (chosen)

```
┌──────────────────────── header ────────────────────────┐
│ ┌·──────────────────────────────────────────────·┐     │  ← fine brass frame draws
│ │  إسلام 24                                       │     │    in once (reduced-motion: static)
│ │  owner intro (1–2 lines)                        │     │
│ │  ┌ ابدأ من هنا ─────────────────────────────┐   │     │  ← owner's startingPoint only
│ │  │ title · kind                    [اقرأ]   │   │     │
│ │  └──────────────────────────────────────────┘   │     │
│ │  [ ابحث باسم أو موضع ٢:٢٥٥ ............ ]       │     │
│ └·──────────────────────────────────────────────·┘     │
│  تابع من حيث توقفت … (only if opted in & a point exists)│
│                                                         │
│  المحتويات                                              │
│  ١  أسماء الله الحسنى         ›                         │  ← table of contents,
│  ٢  مقاطع من القرآن           ›                         │    one row per section that
│  ٣  استمع وشاهد               ›                         │    actually has content
│  ٤  الرحلات                   ›                         │
│                                                         │
│  من اختيار الموقع: owner sequence (≤6 links)            │
└─────────────────────────────────────────────────────────┘
```

Strength: on a phone the first screen answers "what is this / where do I
start / how do I find X" in one thumb-length. It degrades cleanly: with an
empty CMS it becomes title + search + whatever sections exist.

## B — "Index card wall"

```
┌──────────────────────── header ────────────────────────┐
│ إسلام 24        [search]                                │
│ ┌────────┐ ┌────────┐ ┌────────┐                        │
│ │ Name   │ │ Passage│ │ Audio  │   featured cards        │
│ └────────┘ └────────┘ └────────┘                        │
│ ┌────────┐ ┌────────┐ ┌────────┐                        │
│ │ Video  │ │ Journey│ │ …      │                        │
│ └────────┘ └────────┘ └────────┘                        │
└─────────────────────────────────────────────────────────┘
```

Rejected: needs many curated items to avoid looking empty (pushes towards
filler), cards compete for attention, reads like a portal (which the
redesign leaves behind), and the one-item state looks broken.

## Refinements after screenshots

See `docs/redesign/REVIEW.md` (screenshot notes per breakpoint).
