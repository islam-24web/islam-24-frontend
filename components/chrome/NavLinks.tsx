"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export interface NavItem { href: string; label: string }

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname() || "/";
  return (
    <nav className="r-nav" aria-label="الأقسام الرئيسية">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={isCurrent(pathname, i.href) ? "page" : undefined}>{i.label}</Link>
      ))}
    </nav>
  );
}

export function MobileNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  return (
    <>
      <button
        type="button" className="r-icon-button r-menu-button" aria-expanded={open} aria-controls="r-mobile-nav"
        aria-label={open ? "إغلاق القائمة" : "فتح القائمة"} onClick={() => setOpen((o) => !o)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      <nav id="r-mobile-nav" className="r-mobile-nav r-container" aria-label="الأقسام الرئيسية" hidden={!open}
        style={{ position: "absolute", insetInline: 0, insetBlockStart: "100%", background: "var(--paper)", inlineSize: "100%", paddingInline: "1.25rem" }}>
        <ul>
          {items.map((i) => (
            <li key={i.href}><Link href={i.href} aria-current={isCurrent(pathname, i.href) ? "page" : undefined}>{i.label}</Link></li>
          ))}
        </ul>
      </nav>
    </>
  );
}
