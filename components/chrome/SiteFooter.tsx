import Link from "next/link";

export default function SiteFooter({ pages, hasSources }: { pages: { slug: string; label: string }[]; hasSources: boolean }) {
  const links = [...pages.map((p) => ({ href: `/${p.slug}`, label: p.label }))];
  if (hasSources) links.splice(Math.min(1, links.length), 0, { href: "/sources", label: "المصادر" });
  return (
    <footer className="r-footer">
      <div className="r-container">
        {links.length > 0 && (
          <nav aria-label="صفحات الموقع">
            <ul>{links.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
          </nav>
        )}
        <p style={{ marginBlockStart: "1rem" }}>إسلام 24</p>
      </div>
    </footer>
  );
}
