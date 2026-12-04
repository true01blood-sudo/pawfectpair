"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ProductPlaceholder } from "@/components/PawPlaceholder";
import { useCart } from "@/components/CartContext";
import { useLocale } from "@/lib/i18n/useLocale";
import { getT } from "@/lib/i18n";

type Product = {
  id: string;
  name: string;
  price_cents: number;
  currency: string;
  photo_url: string | null;
  category: string | null;
  delivery_info: string | null;
  seller_name: string | null;
  species_tags: string[] | null;
  stock: number;
};

type Props = {
  products: Product[];
  petName: string | null;
  petSpecies: string | null;
  isLoggedIn: boolean;
};

const CATEGORY_META = [
  { id: "", key: "all" as const, emoji: "🛍️" },
  { id: "food", key: "food" as const, emoji: "🦴" },
  { id: "toys", key: "toys" as const, emoji: "🎾" },
  { id: "health", key: "health" as const, emoji: "💊" },
  { id: "accessories", key: "accessories" as const, emoji: "🎀" },
  { id: "care", key: "care" as const, emoji: "✂️" },
];

export default function MagazinClient({ products, petName, petSpecies, isLoggedIn }: Props) {
  const locale = useLocale();
  const t = getT(locale);
  const [activeCategory, setActiveCategory] = useState("");
  const [forLuna, setForLuna] = useState(false);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const cart = useCart();

  const CATEGORIES = CATEGORY_META.map((cat) => ({
    ...cat,
    label: t.shopApp.categories[cat.key],
  }));

  function formatPrice(cents: number, currency: string) {
    if (cents === 0) return t.shopApp.priceOnRequest;
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }

  function handleAdd(product: Product) {
    cart.add({
      id: product.id,
      name: product.name,
      price_cents: product.price_cents,
      currency: product.currency,
      photo_url: product.photo_url,
      stock: product.stock,
    }, 1);
    setAddedIds((s) => new Set([...s, product.id]));
    setTimeout(() => {
      setAddedIds((s) => {
        const next = new Set(s);
        next.delete(product.id);
        return next;
      });
    }, 1000);
  }

  const filtered = products.filter((p) => {
    if (activeCategory && p.category !== activeCategory) return false;
    if (forLuna && petSpecies) {
      const tags = p.species_tags ?? [];
      if (tags.length > 0 && !tags.includes(petSpecies.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 pb-28 md:pb-8">
      {/* Header */}
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
            {t.shopApp.pageTitle}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--muted)" }}>
            {t.shopApp.tagline}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isLoggedIn && (
            <Link
              href="/magazin/cos"
              className="relative rounded-full border px-4 py-2 text-sm font-medium flex items-center gap-1.5"
              style={{ background: "var(--card-bg)", borderColor: "var(--card-border)", color: "var(--foreground)" }}
            >
              🛒
              {cart.count > 0 && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
                  style={{ background: "var(--primary)" }}
                >
                  {cart.count}
                </span>
              )}
            </Link>
          )}
        </div>
      </div>

      {/* "For Luna" filter */}
      {petName && (
        <div
          className="mb-4 flex items-center gap-3 rounded-2xl border p-3 cursor-pointer transition-all"
          style={{
            background: forLuna
              ? "color-mix(in srgb, var(--primary) 8%, transparent)"
              : "var(--card-bg)",
            borderColor: forLuna ? "var(--primary)" : "var(--card-border)",
          }}
          onClick={() => setForLuna(!forLuna)}
        >
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-lg flex-shrink-0"
            style={{
              background: forLuna
                ? "var(--primary)"
                : "color-mix(in srgb, var(--primary) 12%, transparent)",
            }}
          >
            {forLuna ? <span className="text-white">✓</span> : "🐾"}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold" style={{ color: forLuna ? "var(--primary)" : "var(--foreground)" }}>
              {t.shopApp.forPetHeading} {petName}
            </p>
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              {forLuna ? t.shopApp.filteringActiveText : t.shopApp.filterToggleHint}
            </p>
          </div>
          <div
            className="w-10 h-6 rounded-full transition-colors flex-shrink-0"
            style={{ background: forLuna ? "var(--primary)" : "var(--card-border)", position: "relative" }}
          >
            <div
              className="absolute top-1 w-4 h-4 rounded-full bg-white transition-all"
              style={{ left: forLuna ? "calc(100% - 20px)" : "4px" }}
            />
          </div>
        </div>
      )}

      {/* Category tabs */}
      <div className="flex gap-2 mb-5 overflow-x-auto pb-1 -mx-1 px-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className="flex-shrink-0 flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors"
            style={{
              background: activeCategory === cat.id ? "var(--primary)" : "var(--card-bg)",
              borderColor: activeCategory === cat.id ? "var(--primary)" : "var(--card-border)",
              color: activeCategory === cat.id ? "#fff" : "var(--foreground)",
            }}
          >
            <span>{cat.emoji}</span>
            {cat.label}
          </button>
        ))}
      </div>

      {/* Results count */}
      <p className="text-xs mb-4" style={{ color: "var(--muted)" }}>
        {filtered.length} {t.shopApp.productsPlural}{forLuna && petName ? ` ${t.shopApp.forPetInline} ${petName}` : ""}
        {activeCategory ? ` · ${CATEGORIES.find((c) => c.id === activeCategory)?.label}` : ""}
      </p>

      {/* Product grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {filtered.map((p) => {
            const inCart = cart.items.find((i) => i.id === p.id)?.quantity ?? 0;
            const justAdded = addedIds.has(p.id);
            return (
              <div
                key={p.id}
                className="rounded-2xl border overflow-hidden"
                style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
              >
                <Link href={`/magazin/${p.id}`}>
                  <div className="relative aspect-square w-full overflow-hidden">
                    {p.photo_url ? (
                      <Image src={p.photo_url} alt={p.name} fill sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 25vw" className="object-cover" />
                    ) : (
                      <ProductPlaceholder className="h-full w-full" />
                    )}
                    {inCart > 0 && (
                      <span
                        className="absolute top-2 right-2 rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold text-white"
                        style={{ background: "var(--primary)" }}
                      >
                        {inCart}
                      </span>
                    )}
                  </div>
                </Link>

                <div className="p-2.5">
                  <Link href={`/magazin/${p.id}`}>
                    <p
                      className="text-xs font-semibold truncate mb-0.5"
                      style={{ color: "var(--foreground)" }}
                    >
                      {p.name}
                    </p>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {p.seller_name ?? "PetCare"}
                    </p>
                  </Link>

                  <div className="flex items-center justify-between mt-2">
                    <p className="text-sm font-bold" style={{ color: "var(--primary)" }}>
                      {formatPrice(p.price_cents, p.currency)}
                    </p>
                    <button
                      onClick={() => handleAdd(p)}
                      disabled={p.price_cents === 0 || p.stock <= 0 || inCart >= p.stock}
                      title={p.price_cents === 0 ? t.shopApp.priceNotSetYetTooltip : undefined}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{
                        background: justAdded ? "#16a34a" : "var(--primary)",
                        transform: justAdded ? "scale(1.1)" : "scale(1)",
                      }}
                    >
                      {justAdded ? "✓" : "+"}
                    </button>
                  </div>

                  {p.delivery_info && (
                    <p className="text-[10px] mt-1 truncate" style={{ color: "var(--muted)" }}>
                      🚚 {p.delivery_info}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className="rounded-2xl border-2 border-dashed p-12 text-center"
          style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
        >
          <p className="text-4xl mb-3">🛍️</p>
          <p className="font-semibold" style={{ color: "var(--foreground)" }}>
            {forLuna && petName
              ? `${t.shopApp.emptyNoProductsForPetPrefix} ${petName} ${t.shopApp.emptyNoProductsForPetSuffix}`
              : t.shopApp.emptyNoProductsGeneric}
          </p>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            {forLuna ? t.shopApp.tryWithoutFilterPrefix + petName + t.shopApp.tryWithoutFilterSuffix : t.shopApp.comeBackSoonText}
          </p>
          {forLuna && (
            <button
              onClick={() => setForLuna(false)}
              className="mt-4 rounded-full border px-5 py-2 text-sm font-medium"
              style={{ borderColor: "var(--card-border)", color: "var(--primary)" }}
            >
              {t.shopApp.removeFilterButton}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
