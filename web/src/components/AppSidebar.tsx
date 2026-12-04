"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "@/lib/i18n/useLocale";
import { getT } from "@/lib/i18n";

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  );
}

function ExploreIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill={active ? "white" : "currentColor"}/>
    </svg>
  );
}

function CareIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  );
}

function CirclesIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  );
}

function PetsIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 50 50" fill="currentColor" stroke="none" opacity={active ? 1 : 0.7}>
      <ellipse cx="10" cy="16" rx="4" ry="6"/>
      <ellipse cx="40" cy="16" rx="4" ry="6"/>
      <ellipse cx="22" cy="8" rx="5" ry="7"/>
      <ellipse cx="34" cy="8" rx="5" ry="7"/>
      <path d="M25 20 C14 20 8 28 10 38 C12 46 18 48 25 48 C32 48 38 46 40 38 C42 28 36 20 25 20Z"/>
    </svg>
  );
}

function LearnIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </svg>
  );
}

function ShopIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
      <line x1="3" y1="6" x2="21" y2="6"/>
      <path d="M16 10a4 4 0 0 1-8 0"/>
    </svg>
  );
}

function BreedingIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  );
}

function PensiuniIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 4v16"/>
      <path d="M2 8h18a2 2 0 0 1 2 2v10"/>
      <path d="M2 17h20"/>
      <path d="M6 8v9"/>
    </svg>
  );
}

function MemorialIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="2.5"/>
      <path d="M12 2a3 3 0 0 1 0 6 3 3 0 0 1 0-6Z"/>
      <path d="M12 16a3 3 0 0 1 0 6 3 3 0 0 1 0-6Z"/>
      <path d="M2 12a3 3 0 0 1 6 0 3 3 0 0 1-6 0Z"/>
      <path d="M16 12a3 3 0 0 1 6 0 3 3 0 0 1-6 0Z"/>
    </svg>
  );
}

function AdoptionIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  );
}

function HealthIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
    </svg>
  );
}

function PlansIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l3 6 6 .9-4.5 4.4 1 6.2L12 16l-5.5 3.5 1-6.2L3 8.9 9 8z"/>
    </svg>
  );
}

function NearbyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  );
}

function GpsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
      <circle cx="12" cy="12" r="9"/>
    </svg>
  );
}

function AppointmentIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  );
}

function VetIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <line x1="9" y1="22" x2="9" y2="12"/><line x1="15" y1="22" x2="15" y2="12"/>
      <line x1="12" y1="8" x2="12" y2="14"/><line x1="9" y1="11" x2="15" y2="11"/>
    </svg>
  );
}

function ForumIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  );
}

function TrainingIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4"/>
      <path d="M6 20v-2a6 6 0 0 1 12 0v2"/>
      <path d="M2 12l4-4M22 12l-4-4"/>
    </svg>
  );
}

function MatchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
      <path d="M9 11l1.8 1.8L15 9"/>
    </svg>
  );
}

export default function AppSidebar() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = getT(locale);

  const NAV_ITEMS = [
    { href: "/", label: t.appNav.home, Icon: HomeIcon },
    { href: "/explorare", label: t.appNav.explore, Icon: ExploreIcon },
    { href: "/ingrijire", label: t.appNav.care, Icon: CareIcon },
    { href: "/cercuri", label: t.appNav.circles, Icon: CirclesIcon },
    { href: "/animale", label: t.appNav.myPets, Icon: PetsIcon },
  ];

  const SHORTCUTS = [
    { href: "/comunitate", label: t.appNav.petMatch, Icon: MatchIcon },
    { href: "/programari", label: t.appNav.appointments, Icon: AppointmentIcon },
    { href: "/sanatate", label: t.appNav.health, Icon: HealthIcon },
    { href: "/veterinari", label: t.appNav.vets, Icon: VetIcon },
    { href: "/gps", label: t.appNav.gps, Icon: GpsIcon },
    { href: "/antrenament", label: t.appNav.training, Icon: TrainingIcon },
    { href: "/forum", label: t.appNav.forum, Icon: ForumIcon },
    { href: "/educatie", label: t.appNav.education, Icon: LearnIcon },
    { href: "/magazin", label: t.appNav.shop, Icon: ShopIcon },
    { href: "/reproductie", label: t.appNav.breeding, Icon: BreedingIcon },
    { href: "/pensiuni", label: t.appNav.boarding, Icon: PensiuniIcon },
    { href: "/aproape", label: t.appNav.nearby, Icon: NearbyIcon },
    { href: "/planuri", label: t.appNav.plans, Icon: PlansIcon },
    { href: "/adoptii", label: t.appNav.adoption, Icon: AdoptionIcon },
    { href: "/memorial", label: t.appNav.memorial, Icon: MemorialIcon },
  ];

  return (
    <aside
      className="hidden md:flex flex-col w-56 shrink-0 h-full overflow-y-auto border-r"
      style={{ background: "var(--background)", borderColor: "var(--card-border)" }}
    >
      {/* Main nav */}
      <nav className="flex flex-col px-2 gap-0.5 shrink-0 pt-3">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
              style={{
                background: active
                  ? "color-mix(in srgb, var(--primary) 12%, transparent)"
                  : "transparent",
                color: active ? "var(--primary)" : "var(--foreground)",
                fontWeight: active ? 600 : 500,
              }}
            >
              <span className="shrink-0">
                <item.Icon active={active} />
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Shortcuts */}
      <div className="mt-5 px-4 shrink-0">
        <p
          className="text-[10px] font-bold uppercase tracking-widest"
          style={{ color: "var(--muted)" }}
        >
          {t.appNav.shortcutsHeading}
        </p>
      </div>
      <nav className="mt-1 flex flex-col px-2 gap-0.5 shrink-0">
        {SHORTCUTS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors hover:text-primary"
            style={{ color: "var(--muted)" }}
          >
            <span className="shrink-0">
              <item.Icon />
            </span>
            <span className="truncate">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* SOS + Adoption banner (bottom section) */}
      <div className="mt-auto flex flex-col gap-3 px-3 pb-4 shrink-0">
        <Link
          href="/sos"
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors"
          style={{
            background: "color-mix(in srgb, #ef4444 10%, transparent)",
            color: "#ef4444",
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm0 15a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm1-4h-2V7h2v6z"/>
          </svg>
          {t.appNav.sosEmergency}
        </Link>

      {/* Adoption banner */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: "var(--card-bg)",
          border: "1px solid var(--card-border)",
        }}
      >
        <div className="relative aspect-[4/3] overflow-hidden flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, #fff7ed 0%, #fde8d0 100%)" }}>
          <span className="text-5xl select-none">🐕</span>
          <span className="absolute top-2 right-2 text-xs font-bold rounded-full px-2 py-0.5"
            style={{ background: "var(--primary)", color: "white" }}>
            {t.appNav.adoptionBadge}
          </span>
        </div>
        <div className="p-3">
          <p className="text-xs font-semibold leading-snug" style={{ color: "var(--foreground)" }}>
            {t.appNav.adoptionBannerTitle}
          </p>
          <Link
            href="/adoptii"
            className="mt-2 flex items-center gap-1 text-xs font-bold hover:underline"
            style={{ color: "var(--primary)" }}
          >
            {t.appNav.adoptionBannerCta}
          </Link>
        </div>
      </div>
      </div>
    </aside>
  );
}
