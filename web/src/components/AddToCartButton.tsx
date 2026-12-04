"use client";

import { useState } from "react";
import { useCart, type CartItem } from "@/components/CartContext";
import { useLocale } from "@/lib/i18n/useLocale";
import { getT } from "@/lib/i18n";

type Props = {
  product: Omit<CartItem, "quantity">;
};

export default function AddToCartButton({ product }: Props) {
  const locale = useLocale();
  const t = getT(locale);
  const { add, items } = useCart();
  const [flash, setFlash] = useState(false);
  const inCart = items.find((i) => i.id === product.id)?.quantity ?? 0;

  function handleAdd() {
    add(product, 1);
    setFlash(true);
    setTimeout(() => setFlash(false), 1200);
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={product.stock === 0}
      className="min-h-11 rounded-full border-2 px-6 font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      style={{
        borderColor: "var(--primary)",
        background: flash ? "var(--primary)" : "transparent",
        color: flash ? "#fff" : "var(--primary)",
      }}
    >
      {flash
        ? t.shopApp.addedToCartFlashText
        : inCart > 0
        ? `${t.shopApp.inCartPrefix} (${inCart}) · ${t.shopApp.addMoreSuffix}`
        : t.shopApp.addToCartButtonText}
    </button>
  );
}
