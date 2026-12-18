import Link from "next/link";
import { getSectionPresence } from "@/lib/content/queries";

/** Entry points to the reading sections; only sections that have published content are shown. */
export default async function ReaderStrip() {
  const presence = await getSectionPresence().catch(() => null);
  if (!presence) return null;
  const items = [
    presence.quran && { href: "/quran", icon: "📖", title: "مقاطع من القرآن", text: "مقاطع مختارة يُذكر فيها الله تعالى" },
    presence.audio && { href: "/audio", icon: "🎧", title: "استمع", text: "تسجيلات بفصول ونص مكتوب" },
    presence.videos && { href: "/videos", icon: "🎬", title: "شاهد", text: "مقاطع مرئية بفصول ونص مكتوب" },
    presence.journeys && { href: "/journeys", icon: "🧭", title: "الرحلات", text: "مسارات قراءة مرتّبة خطوة خطوة" },
    presence.sources && { href: "/sources", icon: "📚", title: "المصادر", text: "المراجع التي يعتمد عليها الموقع" },
  ].filter(Boolean) as { href: string; icon: string; title: string; text: string }[];
  if (items.length === 0) return null;
  return (
    <section aria-label="اقرأ، استمع، شاهد" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((it) => (
        <Link key={it.href} href={it.href} className="content-card rounded-xl p-4 block transition-shadow hover:shadow-md">
          <span className="text-2xl" aria-hidden="true">{it.icon}</span>
          <p className="mt-2 text-sm font-bold">{it.title}</p>
          <p className="mt-1 text-xs opacity-70">{it.text}</p>
        </Link>
      ))}
    </section>
  );
}
