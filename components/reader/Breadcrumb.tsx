import Link from "next/link";

export default function Breadcrumb({ items }: { items: { href: string; label: string }[] }) {
  return (
    <nav aria-label="مسار التصفح" className="r-citation" style={{ marginBlockEnd: "1rem" }}>
      <ol style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem 0.5rem", listStyle: "none", padding: 0, margin: 0 }}>
        {items.map((it, i) => (
          <li key={it.href} style={{ display: "inline-flex", gap: "0.5rem" }}>
            {i > 0 && <span aria-hidden="true">/</span>}
            <Link href={it.href}>{it.label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
