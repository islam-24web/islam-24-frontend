import { DEFAULT_OG_IMAGE, getSiteUrl } from "@/lib/seo/site"
import { notFound } from 'next/navigation'

const APPS: Record<string, { title: string; description: string }> = {
  sibaq: {
    title: 'سباق الفردوس الأعلى',
    description: 'تطبيق إسلامي لتتبع العبادات اليومية وأعمال القلوب والأذكار',
  },
  sabab: {
    title: 'فاتبع سبباً | Sabab: Your ADHD Action Planner',
    description: 'تطبيق عربي عملي لتنظيم المهام والأفكار وتقليل التشتت عبر مسار واحد قابل للتنفيذ.',
  },
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>
}) {
  const params = await props.params
  const app = APPS[params.slug]
  if (!app) return {}
  const url = `${getSiteUrl()}/apps/${params.slug}`
  return {
    title: app.title,
    description: app.description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      url,
      title: app.title,
      description: app.description,
      images: [{ url: DEFAULT_OG_IMAGE.url, width: DEFAULT_OG_IMAGE.width, height: DEFAULT_OG_IMAGE.height }],
    },
  }
}

export default async function AppPage(props: {
  params: Promise<{ slug: string }>
}) {
  const params = await props.params
  if (!APPS[params.slug]) notFound()

  return (
    <>
    <h1 className="sr-only">{APPS[params.slug].title}</h1>
    <iframe
      src={`/apps/${params.slug}/index.html`}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        border: 'none',
      }}
      title={APPS[params.slug].title}
    />
    </>
  )
}
// ادناه عشان لو حبيب اضيف تطبيق تاني 
//  const APPS: Record<string, { title: string; description: string }> = {
//   sibaq: {
//     title: 'سباق الفردوس الأعلى',
//     description: 'تطبيق إسلامي لتتبع العبادات اليومية وأعمال القلوب والأذكار',
//   },
//   adhkar: {                           // ← السطر الجديد
//     title: 'تطبيق الأذكار',           // ← اسمه
//     description: 'أذكار الصباح والمساء', // ← وصفه
//   },
// }
