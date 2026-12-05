"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n/useLocale";
import { getT } from "@/lib/i18n";

interface BreadcrumbItem {
  href?: string;
  label: string;
}

export default function Breadcrumb({ items }: { items?: BreadcrumbItem[] }) {
  const pathname = usePathname();
  const locale = useLocale();
  const t = getT(locale);

  // If items prop provided (legacy admin pages), use those directly
  let crumbs: BreadcrumbItem[];
  if (items && items.length > 0) {
    crumbs = items;
  } else {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length <= 1) return null;
    crumbs = [{ label: t.breadcrumbApp.home, href: "/" }];
    let running = "";
    for (const seg of segments) {
      running += "/" + seg;
      const label = t.breadcrumbApp.segments[seg as keyof typeof t.breadcrumbApp.segments]
        ?? (seg.length > 8 ? `${seg.slice(0, 8)}…` : seg);
      crumbs.push({ label, href: running });
    }
  }

  return (
    <nav className="flex items-center gap-1 text-xs mb-4 flex-wrap" aria-label="breadcrumb">
      {crumbs.map((crumb, i) => {
        const isLast = i === crumbs.length - 1;
        return (
          <span key={crumb.href ?? crumb.label} className="flex items-center gap-1">
            {i > 0 && (
              <span style={{ color: "var(--muted)" }}>/</span>
            )}
            {isLast || !crumb.href ? (
              <span className="font-semibold" style={{ color: "var(--foreground)" }}>
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="hover:underline transition-colors"
                style={{ color: "var(--primary)" }}
              >
                {crumb.label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
