import { cookies } from "next/headers";
import { requireAdminModule } from "@/lib/admin-access";
import Breadcrumb from "@/components/Breadcrumb";
import { getT, type Locale } from "@/lib/i18n";

export default async function AdminComenziPage() {
  const { supabase } = await requireAdminModule("comenzi");
  const cookieStore = await cookies();
  const locale = (cookieStore.get("locale")?.value ?? "ro") as Locale;
  const t = getT(locale);

  const { data: orders } = await supabase
    .from("orders")
    .select("id, total_cents, currency, status, created_at, profiles(full_name)")
    .order("created_at", { ascending: false });

  const { data: items } = await supabase
    .from("order_items")
    .select("order_id, quantity, unit_price_cents, products(name, base_price_cents, seller_id, profiles(full_name))");

  const totalRevenueCents = orders?.reduce((sum, o) => sum + o.total_cents, 0) ?? 0;

  let totalMarkupCents = 0;
  items?.forEach((it) => {
    const product = it.products as unknown as { base_price_cents: number | null } | null;
    if (product?.base_price_cents != null) {
      totalMarkupCents += (it.unit_price_cents - product.base_price_cents) * it.quantity;
    }
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ href: "/", label: t.adminCoreApp.common.breadcrumbHome }, { href: "/profil", label: t.adminCoreApp.common.breadcrumbProfile }, { href: "/admin", label: t.adminCoreApp.common.breadcrumbPanel }, { label: t.adminCoreApp.comenzi.breadcrumbCurrent }]} />
      <h1 className="text-xl font-bold sm:text-2xl" style={{ color: "var(--foreground)" }}>{t.adminCoreApp.comenzi.title}</h1>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border p-4 shadow-sm" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
          <p className="text-2xl font-bold text-primary">{orders?.length ?? 0}</p>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{t.adminCoreApp.comenzi.totalOrders}</p>
        </div>
        <div className="rounded-2xl border p-4 shadow-sm" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
          <p className="text-2xl font-bold text-primary">{(totalRevenueCents / 100).toFixed(2)} RON</p>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{t.adminCoreApp.comenzi.totalValue}</p>
        </div>
        <div className="rounded-2xl border p-4 shadow-sm" style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}>
          <p className="text-2xl font-bold text-primary">{(totalMarkupCents / 100).toFixed(2)} RON</p>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{t.adminCoreApp.comenzi.totalMarkup}</p>
        </div>
      </div>

      <h2 className="mt-8 mb-3 font-semibold" style={{ color: "var(--foreground)" }}>{t.adminCoreApp.comenzi.historyTitle}</h2>
      {orders && orders.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {orders.map((o) => {
            const buyer = o.profiles as unknown as { full_name: string } | null;
            const orderItems = items?.filter((it) => it.order_id === o.id) ?? [];
            return (
              <li
                key={o.id}
                className="card-hover rounded-xl border p-3 text-sm shadow-sm"
                style={{ borderColor: "var(--card-border)", background: "var(--card-bg)" }}
              >
                <div className="flex items-center justify-between">
                  <p className="font-medium" style={{ color: "var(--foreground)" }}>{buyer?.full_name ?? t.adminCoreApp.comenzi.userFallback}</p>
                  <p className="font-semibold text-primary">{(o.total_cents / 100).toFixed(2)} {o.currency}</p>
                </div>
                <p className="text-xs" style={{ color: "var(--muted)" }}>
                  {new Date(o.created_at).toLocaleString(t.adminCoreApp.common.dateLocale)} · {o.status}
                </p>
                {orderItems.map((it, i) => {
                  const product = it.products as unknown as { name: string; profiles: { full_name: string } | null } | null;
                  return (
                    <p key={i} className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                      {product?.name} × {it.quantity} {t.adminCoreApp.comenzi.sellerPrefix}{product?.profiles?.full_name ?? t.adminCoreApp.comenzi.sellerFallback}
                    </p>
                  );
                })}
              </li>
            );
          })}
        </ul>
      ) : (
        <p
          className="rounded-2xl border border-dashed p-8 text-center text-sm"
          style={{ borderColor: "var(--card-border)", color: "var(--muted)" }}
        >
          {t.adminCoreApp.comenzi.noOrders}
        </p>
      )}
    </main>
  );
}
