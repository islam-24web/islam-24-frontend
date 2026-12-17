import Link from "next/link";
import { DesktopNav, MobileNav, type NavItem } from "./NavLinks";
import ThemeToggle from "./ThemeToggle";
import { StarNode } from "./FrameOrnament";
import type { SectionPresence } from "@/lib/content/queries";

/** Short primary navigation: only sections that have public content. */
export function navItems(p: SectionPresence): NavItem[] {
  const items: NavItem[] = [];
  if (p.names) items.push({ href: "/asma-allah", label: "الأسماء الحسنى" });
  if (p.quran) items.push({ href: "/quran", label: "القرآن" });
  if (p.audio && p.videos) items.push({ href: "/media", label: "استمع وشاهد" });
  else if (p.audio) items.push({ href: "/audio", label: "استمع" });
  else if (p.videos) items.push({ href: "/videos", label: "شاهد" });
  if (p.journeys) items.push({ href: "/journeys", label: "الرحلات" });
  return items;
}

export default function SiteHeader({ presence }: { presence: SectionPresence }) {
  const items = navItems(presence);
  return (
    <header className="r-header">
      <div className="r-container r-header-row" style={{ position: "relative" }}>
        <Link href="/" className="r-brand" aria-label="إسلام 24 — الصفحة الرئيسية">
          <StarNode className="r-brand-mark" />
          <span>إسلام 24</span>
        </Link>
        <DesktopNav items={items} />
        <MobileNav items={items} />
        <div className="r-header-tools">
          <Link href="/search" className="r-icon-button" aria-label="بحث">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
          </Link>
          <Link href="/saved" className="r-icon-button" aria-label="المحفوظات على هذا الجهاز">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" /></svg>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
