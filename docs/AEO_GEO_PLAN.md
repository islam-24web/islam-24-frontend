# خطة AEO / GEO التقنية — islam-24.com

**تاريخ الفحص:** 30 نوفمبر 2026
**النطاق:** الفرونت اند (Next.js 14 على Railway)، والباك اند (Strapi 5 على Railway)، وCloudflare.
**الاتجاه الجديد:** موقع متخصص في الصحة النفسية وعلاج الإدمان، والـ wellness (تعليم المهارات). التطوير التقني الأول، والمحتوى في مرحلة لاحقة.
**المرجع:** برومبت "Technical AEO & GEO Audit" في محادثة ChatGPT "تقرير دورة AEO PDF"، والتوثيق الرسمي من Google وOpenAI وBing.

> **قاعدة أساسية من Google:** مفيش schema ولا ملف ولا tag خاص بالذكاء الاصطناعي بيضمن الظهور في AI Overviews أو ChatGPT. اللي بيفرق هو أساسيات SEO: صفحات يقدر الزاحف يوصلها، ومحتوى واضح وموثوق. كل اللي تحت مبني على كده.

---

## 1. الملخص التنفيذي

| السؤال | الإجابة |
|---|---|
| الموجود ويشتغل صح | الصفحات بتتعرض HTML كامل من السيرفر (ISR). البوتات مسموح لها. canonical وsitemap شغالين. schema للمقالة فيه FAQ ومصادر وspeakable. فيه خانات إجابة سريعة وأسئلة شائعة ومصادر وتاريخ مراجعة في Strapi. فيه llms.txt. وCloudflare مش بيحجب بوتات الذكاء الاصطناعي. |
| الموجود ومحتاج تطوير | الكاتب مجرد اسم نصي، وفي الـ schema الكاتب هو المؤسسة. المصادر ناقصها بيانات (الناشر، السنة، DOI). التصنيفات مجرد قوائم، مش صفحات موضوع. ملف llms.txt مكتوب يدوياً بتصنيفات إسلامية. |
| مكسور | (1) robots.txt بيمنع `/_next/`، فجوجل مش بيقدر يجيب ملفات CSS/JS والصور. (2) الـ sitemap بيقول إن كل الصفحات اتعدّلت النهارده. (3) webhook التحديث في Strapi بيبعت لـ `www`، و`www` بيتحوّل، فالتحديث الفوري بيفشل. |
| الناقص | صفحات للكُتّاب والمراجعين الطبيين، ومراجع طبي على كل مقالة. سياسة تحريرية. تنبيه طبي وصندوق دعم للأزمات. نقاط مختصرة (Key takeaways). فهرس للمقالة. صفحات للحالات والمهارات. IndexNow. Bing Webmaster. قياس الزيارات اللي جاية من الذكاء الاصطناعي. |
| أولوية قصوى | تصليح المكسور (يوم واحد)، وبعده نظام الكُتّاب والمراجعين الطبيين، لأن ده أهم عامل ثقة لمحتوى صحي (YMYL). |
| مش مستاهل دلوقتي | meta tags مخترعة للذكاء الاصطناعي. إضافة كل أنواع Schema. نسخة Markdown لكل صفحة. توليد صفحات أسئلة بالآلاف. |
| تجريبي | llms.txt من الـ CMS، وخاصية Markdown for Agents في Cloudflare (من غير كود). |

---

## 2. الموجود فعلاً (IMPLEMENTED)

| العنصر | الدليل |
|---|---|
| HTML كامل من السيرفر (SSG/ISR) | `app/layout.tsx` بقى من غير `headers()`. المقالات بتتولد بـ `generateStaticParams` في `app/article/[slug]/page.tsx:29` |
| robots.txt يسمح بالبوتات | `app/robots.ts`. ونفس القواعد ظاهرة على https://islam-24.com/robots.txt |
| Cloudflare مش بيحجب | AI Crawler policies: البحث والتدريب والـ Agents كلها "Allow". Bot Fight Mode وAI Labyrinth مقفولين. |
| Canonical لكل صفحة | `alternates.canonical` في كل `generateMetadata` |
| Sitemap | `app/sitemap.ts`: 170 رابط، كلهم بيرجعوا 200 (من فحص 29 نوفمبر) |
| Schema للمقالة | `lib/seo/schema/blog-posting.ts`: BlogPosting + abstract + speakable + citation + wordCount + mainEntity→FAQPage |
| Schema عام | Organization وWebSite وBreadcrumbList وCollectionPage وAboutPage وContactPage وDefinedTerm |
| Schema من الـ CMS | خانة `seo.structured_data` (JSON) + `lib/seo/schema/cms.ts` |
| إجابة سريعة | `quickAnswer` (320 حرف) + `components/article/QuickAnswer.tsx` |
| FAQ | `faqs` (repeatable) + `components/article/FAQList.tsx` + FAQPage schema |
| مصادر | `sources` بنوع المصدر (quran, hadith, medical, research…) + `components/article/Sources.tsx` |
| تاريخ المراجعة | `lastReviewedAt` بيظهر في الصفحة وفي `dateModified` |
| روابط للعناوين | `lib/article/headings.ts` بيضيف id لكل عنوان |
| HTML دلالي | `<main>` في الـ layout، و`<article>` و`<header>` و`<nav>` و`<time>` في صفحة المقالة |
| llms.txt و llms-full.txt | `app/llms.txt/route.ts` و `app/llms-full.txt/route.ts` |
| تحديث عند النشر | `app/api/revalidate/route.ts` + webhook في Strapi (بس الرابط غلط، شوف تحت) |

---

## 3. الفجوات والمشاكل

مقياس قوة الدليل: **رسمي** = متطلب موثّق رسمياً. **توصية رسمية** = best practice منشورة. **بحث** = دراسات. **تجريبي** = أثره غير مثبت.

| # | المتطلب | الحالة | الدليل | الحل | قوة الدليل | الأولوية | الجهد |
|---|---|---|---|---|---|---|---|
| 1 | جوجل يقدر يجيب CSS/JS والصور | **FIXED** (9417946) | `app/robots.ts:12` فيه `Disallow: /_next/`. ده بيمنع `/_next/static` (CSS/JS) و`/_next/image` (كل صور الموقع). | نشيل `/_next/` من الـ disallow | رسمي | P0 | 5 دقايق |
| 2 | lastmod حقيقي في الـ sitemap | **FIXED** (9417946) | `app/sitemap.ts`: كل الصفحات `lastModified: new Date()`. جوجل بيتجاهل lastmod لما يكتشف إنه مش دقيق. | نستخدم `lastReviewedAt` أو `updatedAt` لكل مقالة | رسمي | P0 | ساعة |
| 3 | التحديث الفوري عند النشر | **FIXED** (Trigger = Success) | الـ webhook في Strapi بيبعت لـ `https://www.islam-24.com/api/revalidate`، و`www` بيتحوّل 301، والـ POST بيضيع في التحويل. زرار Trigger في Strapi رجّع **Error 405** (اتجرّب في 30 نوفمبر). | نغيّر الرابط لـ `https://islam-24.com/api/revalidate` | — | P0 | دقيقة |
| 4 | التاريخ في الـ schema زي التاريخ الظاهر | **FIXED** (9417946) | الصفحة بتعرض `published_date`، والـ schema بيستخدم `publishedAt` (تاريخ النظام). | نوحّدهم على `published_date` | توصية رسمية | P1 | 15 دقيقة |
| 5 | الكاتب شخص حقيقي له صفحة | **MISSING** | `author_name` نص حر. في الـ schema `author` = المؤسسة (`blog-posting.ts:84`). | collection جديد اسمه Author + صفحات `/author/[slug]` + Person schema | توصية رسمية | P1 | 1–2 يوم |
| 6 | مراجع طبي وتاريخ مراجعة | **MISSING** | مفيش relation للمراجع. `lastReviewedAt` موجود. | `medical_reviewer` (→Author) و`next_review_due` + `MedicalWebPage.reviewedBy/lastReviewed` | توصية رسمية (YMYL) | P1 | يوم |
| 7 | سياسة تحريرية ومراجعة طبية | **MISSING** | مفيش صفحة. Organization schema من غير `publishingPrinciples`. | صفحتين في Strapi (Pages) + ربطهم في الفوتر والـ schema | توصية رسمية | P1 | نص يوم (كود) |
| 8 | تنبيه طبي وصندوق دعم للأزمات | **MISSING** | — | toggle في المقالة + أرقام الخطوط الساخنة تتحط من Strapi لكل دولة. ضروري لمواضيع زي الانتحار وإيذاء النفس. | توصية رسمية + سلامة | P1 | نص يوم |
| 9 | Key takeaways | **MISSING** | — | خانة repeatable (3–5 نقاط) + component | بحث | P1 | ساعتين |
| 10 | فهرس المقالة (TOC) | **MISSING** | الـ id موجودة على العناوين، بس مفيش فهرس | فهرس تلقائي من عناوين H2 | توصية رسمية (UX) | P2 | ساعتين |
| 11 | المصادر فيها بيانات كاملة | **PARTIAL** | `source-citation`: label وurl وkind وreference بس | نضيف publisher وyear وdoi وpmid وevidence_type (guideline / systematic review / RCT…) ونحدّث `citation` في الـ schema | بحث | P1 | نص يوم |
| 12 | صفحات موضوع (Topic hubs) للحالات والعلاجات والمهارات | **MISSING** | التصنيف = اسم ووصف وقائمة مقالات | نطوّر Category: entity_type وتعريف قصير وأسماء بديلة وWikidata ID وFAQs ومصادر ومقالة رئيسية (pillar) + schema `about: MedicalCondition` مع sameAs | توصية رسمية + بحث | P1 | 2 يوم |
| 13 | روابط داخلية مقصودة | **PARTIAL** | "مقالات ذات صلة" = نفس التصنيف بس (`getRelatedArticles`) | relation يدوي `related_articles` + روابط للـ hub | توصية رسمية | P1 | نص يوم |
| 14 | بيانات المؤسسة من مكان واحد | **PARTIAL** | الوصف والاسم مكتوبين في الكود (`organization.ts`) و`SITE_PROFILES` فاضي | Single type اسمه Site Settings في Strapi: الاسم والوصف والشعار وsameAs وknowsAbout وتواصل. منه بيتولد الـ schema وllms.txt والفوتر. | توصية رسمية | P1 | يوم |
| 15 | IndexNow (Bing وYandex وغيرهم) | **MISSING** | — | ملف مفتاح في `public/` + نبعت ping من `/api/revalidate` عند النشر | رسمي (للمحركات المشاركة) | P2 | ساعتين |
| 16 | Bing Webmaster Tools + Search Console | **NOT VERIFIED** | فيه TXT لجوجل في الـ DNS. Bing مش واضح. | تسجّل في الاتنين وتبعت الـ sitemap. Bing فيه تقرير AI Performance للاستشهادات. | رسمي | P1 | 15 دقيقة (من عندك) |
| 17 | كل التتبع من GTM + قياس زيارات الذكاء الاصطناعي | **PARTIAL** | حاوية GTM فيها Microsoft Clarity وAhrefs Analytics بس. GA4 (`G-148QLR48P0`) متحمّل لوحده من `layout.tsx:53`، فمفيش عدّ مزدوج. | ننقل GA4 جوه GTM (Google tag)، وبعدها نشيل `<GoogleAnalytics>` من الكود. نعمل channel group في GA4 للمصادر chatgpt.com وperplexity.ai وgemini.google.com وcopilot.microsoft.com وclaude.ai. | توصية رسمية | P1 | ساعة |
| 18 | مراقبة الزواحف | **PARTIAL** | Cloudflare AI Crawl Control → Metrics متاح ببلاش | نتابعه شهرياً. مش محتاج كود. | — | P2 | — |
| 19 | الصفحة الرئيسية كـ hub للموضوعات | **PARTIAL** | الـ dynamic zone فيها بلوكات إسلامية (daily tiles وأسماء الله وتطبيقات) | بلوكات جديدة: topic hubs، وشريط ثقة (المراجعين والسياسة)، وFAQ، وبانر دعم. والـ schema يبقى ItemList للـ hubs. | توصية رسمية | P1 | 1–2 يوم |
| 20 | HSTS وheaders أمان | **MISSING** | `next.config.js:44`: مفيش HSTS ولا CSP | HSTS من Cloudflare (SSL/TLS → Edge Certificates) | توصية رسمية | P2 | 10 دقايق |
| 21 | اختبارات تلقائية | **MISSING** | مفيش `.github/workflows` | GitHub Action: build + فحص الـ schema + كل روابط الـ sitemap ترجع 200 + مفيش noindex غلط | — | P2 | نص يوم |
| 22 | سرعة الموقع (Core Web Vitals) | **NOT VERIFIED** | الحد اليومي لـ PageSpeed API خلص | تقيس على pagespeed.web.dev | رسمي | P1 | — |
| 23 | تنظيف الباك اند | **PARTIAL** | Strapi لسه فيه job وjob-category وcompany وsource بتاع الوظايف | نمسحهم (فيه داتا هتتمسح، محتاج موافقتك) | — | P2 | ساعة |
| 24 | llms.txt من الـ CMS | **PARTIAL** | تصنيفات مكتوبة يدوياً، وفيها تصنيفات فاضية | يتولد من Site Settings والتصنيفات اللي فيها مقالات | تجريبي | P3 | ساعتين |
| 25 | hreflang | **NOT APPLICABLE** | الموقع عربي بس (`/en` بيرجع 410) | لو قررت تعمل نسخة إنجليزي نرجع له | رسمي | — | — |

---

## 4. نموذج المحتوى المقترح في Strapi (للصحة النفسية)

الفكرة إننا نزوّد على اللي موجود وما نبنيش من الأول. Collection جديد واحد بس (Author) وsingle type واحد (Site Settings)، والباقي خانات بتتضاف.

### Author (جديد)
`name`، `slug`، `role` (كاتب / مراجع طبي / محرر)، `job_title` (مثلاً "أخصائي نفسي إكلينيكي")، `credentials` (المؤهلات)، `license` (جهة الترخيص ورقمه، اختياري)، `bio` (نبذة)، `photo`، `expertise` (relation بالتصنيفات)، `same_as` (روابط LinkedIn، صفحة العيادة، ORCID)
→ صفحة `/author/[slug]` + `ProfilePage` + `Person` (فيه `hasCredential` و`knowsAbout`)

### Article (خانات جديدة)
| الخانة | الاستخدام |
|---|---|
| `author` → Author | بدل `author_name` (القديم يفضل للمقالات القديمة) |
| `medical_reviewer` → Author | "راجعه طبياً: د. …" + `reviewedBy` |
| `next_review_due` | تنبيه للمحتوى القديم |
| `article_type` | guide / condition / treatment / skill / story / news |
| `primary_question` | السؤال الأساسي اللي المقالة بتجاوبه |
| `key_takeaways` (repeatable) | 3–5 نقاط مختصرة تحت الإجابة السريعة |
| `steps` (repeatable) | لمقالات المهارات: خطوات مرقمة + `HowTo` schema (للمعنى بس، جوجل وقّف نتايج HowTo الغنية) |
| `related_articles` → Article | روابط داخلية مقصودة |
| `show_crisis_box`، `show_medical_disclaimer` | صندوق دعم الأزمات والتنبيه الطبي |

### Source citation (خانات جديدة)
`publisher`، `year`، `doi`، `pmid`، `accessed_at`، و`evidence_type` (guideline، systematic review، RCT، observational، expert opinion، book)

### Category → Topic hub (خانات جديدة)
`entity_type` (condition / addiction / therapy / skill / general)، `short_definition`، `alternate_names` (المرادفات، بما فيها العامية)، `wikidata_id`، `intro` (rich text)، `pillar_article`، `faqs`، `sources`
→ schema: `CollectionPage` + `about: MedicalCondition / MedicalTherapy` مع `sameAs` لـ Wikidata

### Site Settings (single type جديد)
اسم الموقع وعنوانه البديل، والوصف، والشعار، و`same_as`، و`knows_about`، وبيانات التواصل، ورابط السياسة التحريرية، وأرقام الدعم النفسي لكل دولة، ونص التنبيه الطبي.

### Homepage (بلوكات جديدة في الـ dynamic zone)
`topic-hubs` (شبكة الحالات والمهارات)، `trust-strip` (المراجعين + السياسة)، `faq-block` (+ FAQPage)، `crisis-banner`. البلوكات الإسلامية تفضل موجودة لحد ما تقرر.

---

## 5. خطة التنفيذ

| المرحلة | المحتوى | الملفات | المدة | التراجع |
|---|---|---|---|---|
| **1. تصليح المكسور** | البنود 1، 2، 3، 4، 20 | `app/robots.ts`، `app/sitemap.ts`، `lib/seo/schema/blog-posting.ts`، webhook في Strapi، Cloudflare | يوم | git revert |
| **2. الثقة (E-E-A-T)** | Author والمراجع الطبي والسياسة التحريرية والتنبيه الطبي وصندوق الأزمات وSite Settings (البنود 5–8 و14) | Strapi: `src/api/author`، `src/api/site-setting`، `article/schema.json`. Frontend: `app/author/[slug]`، `components/article/*`، `lib/seo/schema/person.ts`، `organization.ts` | 3–4 أيام | الخانات الجديدة اختيارية، فالمقالات القديمة مش هتتأثر |
| **3. مقالة Answer-first** | Key takeaways والفهرس والخطوات والمصادر الكاملة والروابط اليدوية وMedicalWebPage (البنود 9–11 و13) | `article/schema.json`، `source-citation.json`، `app/article/[slug]/page.tsx`، `components/article/*` | 2–3 أيام | نفس اللي فوق |
| **4. Topic hubs + الرئيسية** | Category → hub والبلوكات الجديدة في الرئيسية (البنود 12 و19) | `category/schema.json`، `components/blocks/*`، `app/category/[slug]`، `app/page.tsx` | 3–4 أيام | البلوكات القديمة تفضل |
| **5. القياس والأتمتة** | IndexNow وAnalytics وCI وتنظيف الباك اند (البنود 15–17 و21 و23) | `app/api/revalidate`، `public/<key>.txt`، `.github/workflows/ci.yml` | 2 يوم | — |
| **6. تجريبي** | llms.txt من الـ CMS وMarkdown for Agents (البند 24) | `app/llms*.txt` | نص يوم | نقفله |

كل تغيير في Strapi = **خانات بتتضاف بس**، من غير مسح ولا تغيير لخانات موجودة. Strapi بيضيف الأعمدة لوحده لما ينزل على Railway.

---

## 6. اختبارات القبول

- `curl /robots.txt`: مفيش `Disallow: /_next/`. وGoogle Rich Results Test يعرض الصفحة بالصور والـ CSS.
- `sitemap.xml`: الـ `lastmod` بتاع كل مقالة = `updatedAt` بتاعها، ومش تاريخ النهارده.
- تعدّل مقالة في Strapi: تظهر على الموقع في أقل من 10 ثواني، وlog الـ webhook يقول 200.
- صفحة المقالة: `datePublished` في الـ schema = التاريخ الظاهر.
- مقالة ليها كاتب ومراجع: الـ JSON-LD فيه `author` (Person بـ @id صفحته) و`reviewedBy` و`lastReviewed`، والصفحة بتعرض الاتنين بلينك.
- `validator.schema.org`: 0 errors على مقالة وصفحة كاتب وhub والرئيسية.
- مقالة من غير الخانات الجديدة: تتعرض زي ما هي من غير أخطاء.
- CI: الـ build ينجح، وكل روابط الـ sitemap ترجع 200، ومفيش صفحة مهمة عليها `noindex`.

---

## 7. حاجات مش هنعملها

| الممارسة | السبب |
|---|---|
| meta tags مخترعة باسم AI/GEO | مفيش محرك بيقراها |
| كل أنواع Schema.org | بنستخدم اللي له بيانات حقيقية بس |
| نسخة Markdown لكل صفحة | مش متطلب مثبت. لو حبيت تجرب، Cloudflare فيه toggle |
| آلاف صفحات الأسئلة الأوتوماتيك | بتضر الجودة، وخصوصاً في محتوى صحي |
| فتح الحماية لكل البوتات | الإعداد الحالي في Cloudflare كويس |
| إعادة بناء الموقع | البنية الحالية (SSR/ISR) سليمة |

---

## 8. القرارات (اتخدت في 30 نوفمبر 2026)

| القرار | الإجابة |
|---|---|
| الاسم والدومين | **موقعين منفصلين.** islam-24.com يفضل إسلامي. الصحة النفسية والإدمان والمهارات على دومين جديد (الاسم لسه بيتحدد). |
| اللغة | عربي بس حالياً. مش محتاجين hreflang. |
| المراجع الطبي | صاحب الموقع: صيدلي وكاتب محتوى طبي، وهيحط رابط صفحته على LinkedIn في `same_as`. |
| المحتوى الإسلامي | يفضل على islam-24.com. |
| Analytics | GTM لكل حاجة. |

## 9. الموقع الجديد (الصحة النفسية)

- **الكود:** repo جديد للفرونت ورepo جديد للباك، منسوخين من islam-24 بعد ما نشيل الأجزاء الإسلامية (أسماء الله، التطبيقات، الأذكار اليومية، وcontent types بتاعة `app-*` و`divine-name` والوظايف). كل إصلاحات المرحلة 1 بتتنقل معاهم.
- **الاستضافة:** Strapi وPostgres وNext جداد على Railway. تكلفة الاستخدام هتزيد، فراجع Usage في Railway بعد أول أسبوع.
- **ليه مش Strapi واحد للموقعين؟** كل موقع كيان مستقل بمؤسسة وكُتّاب وتصنيفات مختلفة. لو خلطناهم، الـ schema وllms.txt وصلاحيات المحررين هيتلخبطوا.
- **المراحل 2–4** (الكُتّاب والمراجعين، والمقالة الطبية، وTopic hubs) تتبني على الموقع الجديد من الأول. islam-24 ياخد منها الحاجات العامة بس، زي صفحات الكُتّاب والـ Key takeaways.
- **صفحة المراجع:** `/author/<slug>` بـ `Person` (jobTitle: صيدلي وكاتب محتوى طبي، hasCredential: بكالوريوس صيدلة، sameAs: LinkedIn). المقالات تربط بيها عن طريق `reviewedBy`.
- **تنبيه:** لو الاسم فيه "24"، لازم الموقع يوضح إنه مش خدمة طوارئ أو دعم 24 ساعة، ويحط أرقام الخطوط الساخنة الرسمية.
