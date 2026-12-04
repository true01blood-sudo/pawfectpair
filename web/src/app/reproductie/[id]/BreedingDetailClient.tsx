"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { StarsDisplay, StarsInput } from "@/components/Stars";
import { submitBreedingReview } from "../actions";
import { useLocale } from "@/lib/i18n/useLocale";
import { getT } from "@/lib/i18n";

type Tab = "overview" | "pedigree" | "sanatate" | "premii" | "pui" | "recenzii";

type Review = {
  user_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  profiles: { full_name: string } | null;
};

type Props = {
  listing: Record<string, unknown>;
  owner: Record<string, unknown> | null;
  reviews: Review[];
  currentUserId: string | null;
  isLoggedIn: boolean;
};

function GenderBadge({ gender, maleLabel, femaleLabel }: { gender: string | null; maleLabel: string; femaleLabel: string }) {
  if (!gender) return null;
  const isMale = gender === "mascul";
  return (
    <span
      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
      style={{
        background: isMale ? "color-mix(in srgb, #3b82f6 15%, transparent)" : "color-mix(in srgb, #ec4899 15%, transparent)",
        color: isMale ? "#2563eb" : "#db2777",
      }}
    >
      {isMale ? maleLabel : femaleLabel}
    </span>
  );
}

export default function BreedingDetailClient({ listing, owner, reviews, currentUserId, isLoggedIn }: Props) {
  const locale = useLocale();
  const t = getT(locale);
  const TAB_LABELS: Record<Tab, string> = {
    overview: t.breedingApp.tabLabels.overview,
    pedigree: t.breedingApp.tabLabels.pedigree,
    sanatate: t.breedingApp.tabLabels.health,
    premii: t.breedingApp.tabLabels.awards,
    pui: t.breedingApp.tabLabels.offspring,
    recenzii: t.breedingApp.tabLabels.reviews,
  };

  const [tab, setTab] = useState<Tab>("overview");
  const [inquirySent, setInquirySent] = useState(false);
  const [shared, setShared] = useState(false);

  const healthTests = (listing.health_tests as string[] | null) ?? [];
  const title = listing.title as string;
  const breed = listing.breed as string | null;
  const species = listing.species as string;
  const ageYears = listing.age_years as number | null;
  const city = listing.city as string | null;
  const description = listing.description as string | null;
  const pedigreeInfo = listing.pedigree_info as string | null;
  const priceInfo = listing.price_info as string | null;
  const photoUrl = listing.photo_url as string | null;
  const photos = (listing.photos as string[] | null) ?? [];
  const gender = listing.gender as string | null;
  const isChampion = (listing.is_champion as boolean | null) ?? false;
  const awards = (listing.awards as string[] | null) ?? [];
  const littersCount = (listing.litters_count as number | null) ?? 0;
  const offspringCount = (listing.offspring_count as number | null) ?? 0;
  const offspringPhotos = (listing.offspring_photos as string[] | null) ?? [];
  const listingId = listing.id as string;

  const ownerName = (owner?.full_name as string | null) ?? t.breedingApp.ownerFallbackName;
  const ownerVerified = (owner?.is_verified as boolean | null) ?? false;

  const gallery = [photoUrl, ...photos].filter(Boolean) as string[];
  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const myReview = currentUserId ? reviews.find((r) => r.user_id === currentUserId) : null;

  const speciesEmoji = species === "caine" ? "🐶" : species === "pisica" ? "🐱" : "🐴";

  return (
    <div className="max-w-2xl mx-auto">
      {/* Back nav */}
      <div className="px-4 pt-4 pb-2">
        <Link
          href="/reproductie"
          className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-primary transition-colors"
          style={{ color: "var(--muted)" }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          {t.breedingApp.backToListingLabel}
        </Link>
      </div>

      {/* Hero image */}
      <div
        className="relative mx-4 rounded-2xl overflow-hidden mb-2"
        style={{ aspectRatio: "4/3", background: "linear-gradient(135deg, #fff7ed 0%, #fde8d0 100%)" }}
      >
        {gallery.length > 0 ? (
          <Image src={gallery[0]} alt={title} fill sizes="(max-width: 640px) 100vw, 576px" className="object-cover" priority />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-8xl">{speciesEmoji}</div>
        )}
        {gallery.length > 1 && (
          <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white">
            1/{gallery.length}
          </span>
        )}
        {/* Favorite + share */}
        <div className="absolute top-3 right-3 flex gap-2">
          <button
            type="button"
            onClick={() => alert(t.breedingApp.favoriteComingSoonAlert)}
            className="h-9 w-9 rounded-full bg-white/90 flex items-center justify-center shadow transition-colors hover:bg-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
          <button
            type="button"
            onClick={async () => {
              const url = typeof window !== "undefined" ? window.location.href : "";
              if (typeof navigator !== "undefined" && navigator.share) {
                try { await navigator.share({ title, url }); } catch {}
              } else if (typeof navigator !== "undefined" && navigator.clipboard) {
                try {
                  await navigator.clipboard.writeText(url);
                  setShared(true);
                  setTimeout(() => setShared(false), 1500);
                } catch {}
              }
            }}
            className="h-9 w-9 rounded-full bg-white/90 flex items-center justify-center shadow transition-colors hover:bg-white"
            title={shared ? t.breedingApp.linkCopiedTitle : t.breedingApp.shareTitle}
          >
            {shared ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
            )}
          </button>
        </div>
      </div>

      {gallery.length > 1 && (
        <div className="px-4 mb-4 flex gap-2 overflow-x-auto pb-1">
          {gallery.slice(1).map((url, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={url} alt={`${title} ${i + 2}`} className="h-16 w-20 shrink-0 rounded-xl object-cover" />
          ))}
        </div>
      )}

      <div className="px-4 space-y-4">
        {/* Title + badges */}
        <div>
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>{title}</h1>
              {reviews.length > 0 && <StarsDisplay rating={avgRating} count={reviews.length} />}
            </div>
            {priceInfo && (
              <div className="text-right shrink-0">
                <p className="text-lg font-bold" style={{ color: "var(--primary)" }}>{priceInfo}</p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <GenderBadge gender={gender} maleLabel={t.breedingApp.genderMale} femaleLabel={t.breedingApp.genderFemale} />
            {isChampion && (
              <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ background: "color-mix(in srgb, #d97706 15%, transparent)", color: "#d97706" }}>
                🏆 {t.breedingApp.showChampionBadge}
              </span>
            )}
            {breed && (
              <span className="text-sm" style={{ color: "var(--muted)" }}>{breed}</span>
            )}
            {ageYears && (
              <span className="text-sm" style={{ color: "var(--muted)" }}>· {ageYears} {t.breedingApp.yearsUnitPlural}</span>
            )}
            {city && (
              <span className="text-sm" style={{ color: "var(--muted)" }}>· 📍 {city}</span>
            )}
          </div>
        </div>

        {/* Owner row */}
        <div
          className="flex items-center gap-3 rounded-2xl border p-3"
          style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
        >
          <div
            className="h-10 w-10 rounded-full flex items-center justify-center text-base font-bold text-white shrink-0"
            style={{ background: "var(--primary)" }}
          >
            {ownerName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm" style={{ color: "var(--foreground)" }}>{ownerName}</span>
              {ownerVerified && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#16a34a">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/>
                </svg>
              )}
            </div>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{t.breedingApp.verifiedBreederLabel}</p>
          </div>
          <Link
            href={isLoggedIn ? "#contact" : "/login"}
            className="rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors hover:border-primary hover:text-primary"
            style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }}
          >
            {t.breedingApp.contactCta}
          </Link>
        </div>

        {/* Health tests (quick view) */}
        {healthTests.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {healthTests.map((test) => (
              <span
                key={test}
                className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                style={{ background: "color-mix(in srgb, #16a34a 12%, transparent)", color: "#16a34a" }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" style={{ display: "none" }}/>
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                {test}
              </span>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div
          className="flex gap-1 rounded-2xl p-1 overflow-x-auto"
          style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
        >
          {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="flex-shrink-0 rounded-xl px-3 py-2 text-sm font-medium transition-colors"
              style={{
                background: tab === t ? "var(--primary)" : "transparent",
                color: tab === t ? "#fff" : "var(--muted)",
              }}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === "overview" && (
          <div className="space-y-3">
            {description ? (
              <div
                className="rounded-2xl border p-4"
                style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
              >
                <h3 className="font-bold text-sm mb-2" style={{ color: "var(--foreground)" }}>
                  {t.breedingApp.aboutPrefix} {title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{description}</p>
              </div>
            ) : (
              <div
                className="rounded-2xl border p-4 text-center"
                style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
              >
                <p className="text-sm" style={{ color: "var(--muted)" }}>{t.breedingApp.noDescriptionText}</p>
              </div>
            )}
          </div>
        )}

        {tab === "pedigree" && (
          <div
            className="rounded-2xl border p-4"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <h3 className="font-bold text-sm mb-2" style={{ color: "var(--foreground)" }}>📜 {t.breedingApp.pedigreeSectionTitle}</h3>
            {pedigreeInfo ? (
              <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: "var(--foreground)" }}>{pedigreeInfo}</p>
            ) : (
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                {t.breedingApp.noPedigreeText}
              </p>
            )}
          </div>
        )}

        {tab === "sanatate" && (
          <div
            className="rounded-2xl border p-4 space-y-3"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <h3 className="font-bold text-sm" style={{ color: "var(--foreground)" }}>{t.breedingApp.healthTestsSectionTitle}</h3>
            {healthTests.length > 0 ? (
              <div className="space-y-2">
                {healthTests.map((test) => (
                  <div key={test} className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: "var(--surface)" }}>
                    <div className="flex items-center gap-2">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                      </svg>
                      <span className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{test}</span>
                    </div>
                    <span
                      className="text-xs font-semibold rounded-full px-2 py-0.5"
                      style={{ background: "color-mix(in srgb, #16a34a 12%, transparent)", color: "#16a34a" }}
                    >
                      {t.breedingApp.testClearBadge}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                {t.breedingApp.noHealthTestsText}
              </p>
            )}
          </div>
        )}

        {tab === "premii" && (
          <div
            className="rounded-2xl border p-4"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            {isChampion && (
              <div className="flex items-center gap-2 mb-3 rounded-xl p-3" style={{ background: "color-mix(in srgb, #d97706 10%, transparent)" }}>
                <span className="text-2xl">🏆</span>
                <span className="text-sm font-bold" style={{ color: "#d97706" }}>{t.breedingApp.championBadgeText}</span>
              </div>
            )}
            {awards.length > 0 ? (
              <ul className="space-y-2">
                {awards.map((award) => (
                  <li key={award} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm" style={{ background: "var(--surface)", color: "var(--foreground)" }}>
                    <span>🎖️</span> {award}
                  </li>
                ))}
              </ul>
            ) : !isChampion ? (
              <div className="text-center py-6">
                <div className="text-4xl mb-3">🏆</div>
                <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{t.breedingApp.noAwardsTitle}</p>
                <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>{t.breedingApp.noAwardsText}</p>
              </div>
            ) : null}
          </div>
        )}

        {tab === "pui" && (
          <div
            className="rounded-2xl border p-4"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            {(littersCount > 0 || offspringCount > 0) && (
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="rounded-xl p-3 text-center" style={{ background: "var(--surface)" }}>
                  <p className="text-xl font-bold" style={{ color: "var(--primary)" }}>{littersCount}</p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>{t.breedingApp.littersUnit}</p>
                </div>
                <div className="rounded-xl p-3 text-center" style={{ background: "var(--surface)" }}>
                  <p className="text-xl font-bold" style={{ color: "var(--primary)" }}>{offspringCount}</p>
                  <p className="text-xs" style={{ color: "var(--muted)" }}>{t.breedingApp.offspringGrownLabel}</p>
                </div>
              </div>
            )}
            {offspringPhotos.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {offspringPhotos.map((url, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={url} alt={`${t.breedingApp.offspringPhotoAlt} ${i + 1}`} className="aspect-square rounded-xl object-cover" />
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <div className="text-4xl mb-3">🐾</div>
                <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{t.breedingApp.noOffspringTitle}</p>
                <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  {t.breedingApp.noOffspringText}
                </p>
              </div>
            )}
          </div>
        )}

        {tab === "recenzii" && (
          <div className="space-y-3">
            {reviews.length > 0 ? (
              reviews.map((r, i) => (
                <div key={i} className="rounded-2xl border p-3 text-sm shadow-sm" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
                  <StarsDisplay rating={r.rating} />
                  <p className="mt-1 font-medium" style={{ color: "var(--foreground)" }}>{r.profiles?.full_name ?? t.breedingApp.reviewerFallbackName}</p>
                  {r.comment && <p className="mt-1" style={{ color: "var(--muted)" }}>{r.comment}</p>}
                </div>
              ))
            ) : (
              <div
                className="rounded-2xl border p-8 text-center"
                style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
              >
                <div className="text-4xl mb-3">⭐</div>
                <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{t.breedingApp.noReviewsTitle}</p>
                <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                  {t.breedingApp.noReviewsText}
                </p>
              </div>
            )}

            {isLoggedIn && !myReview && (
              <form
                action={submitBreedingReview.bind(null, listingId)}
                className="flex flex-col gap-3 rounded-2xl border p-4"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
              >
                <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{t.breedingApp.leaveReviewLabel}</p>
                <StarsInput />
                <textarea
                  name="comment"
                  placeholder={t.breedingApp.commentPlaceholder}
                  rows={2}
                  className="rounded-xl border p-3 text-sm"
                  style={{ borderColor: "var(--card-border)", background: "var(--card-bg)", color: "var(--foreground)" }}
                />
                <button className="min-h-11 self-start rounded-full bg-primary px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90">
                  {t.breedingApp.submitReviewCta}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Contact / Booking CTA */}
        <div
          id="contact"
          className="rounded-2xl border p-4 space-y-3"
          style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
        >
          {priceInfo && (
            <div className="flex items-center justify-between">
              <span className="text-sm" style={{ color: "var(--muted)" }}>{t.breedingApp.servicePriceLabel}</span>
              <span className="font-bold" style={{ color: "var(--foreground)" }}>{priceInfo}</span>
            </div>
          )}
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            💡 {t.breedingApp.verifyDocsTip}
          </p>
          {isLoggedIn ? (
            <button
              type="button"
              onClick={() => setInquirySent(true)}
              disabled={inquirySent}
              className="w-full rounded-full py-3 text-sm font-bold text-white transition-colors disabled:opacity-70"
              style={{ background: inquirySent ? "#16a34a" : "var(--primary)" }}
            >
              {inquirySent ? `✓ ${t.breedingApp.inquirySentLabel}` : t.breedingApp.sendInquiryCta}
            </button>
          ) : (
            <Link
              href="/login"
              className="block w-full rounded-full py-3 text-center text-sm font-bold text-white"
              style={{ background: "var(--primary)" }}
            >
              {t.breedingApp.loginToContactCta}
            </Link>
          )}
        </div>

        {/* Responsible breeding notice */}
        <div
          className="rounded-2xl border p-4 flex items-start gap-3 mb-2"
          style={{
            background: "color-mix(in srgb, #f59e0b 8%, transparent)",
            borderColor: "color-mix(in srgb, #f59e0b 25%, transparent)",
          }}
        >
          <span className="text-xl shrink-0">⚠️</span>
          <p className="text-xs leading-relaxed" style={{ color: "var(--foreground)" }}>
            {t.breedingApp.responsibleBreedingNotice}
          </p>
        </div>
      </div>
    </div>
  );
}
