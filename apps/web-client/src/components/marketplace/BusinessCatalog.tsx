"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Expand,
  MessageSquare,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { productsApi } from "@/lib/api/marketplace";
import { cartCount, cartSubtotal, useCartStore } from "@/lib/store/cartStore";
import { notifySuccess } from "@/lib/notify";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { SafeImage } from "@/components/common/SafeImage";
import { ImageDialog } from "@/components/common/ImageDialog";
import { ReplaceCartDialog } from "./ReplaceCartDialog";
import { formatPrice, toNumber } from "@/lib/utils";
import { whatsappUrl } from "@/types";
import type { Business, Product } from "@/types";

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
export function BusinessCatalog({ business }: { business: Business }) {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("");
  const [photo, setPhoto] = useState<Product | null>(null);
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);
  const {
    business: cartBusiness,
    items,
    add,
    replaceWith,
    setQuantity,
  } = useCartStore();
  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const data = (await productsApi.byBusiness(business.id)).data;
      setProducts(data);
      if (useCartStore.getState().pruneServices(data)) notifySuccess(t('marketplace.cart.servicesRemoved'));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [business.id]);
  useEffect(() => {
    load();
    setSearch("");
    setSection("");
  }, [load]);
  useEffect(() => {
    if (loading || !window.location.hash.startsWith("#product-")) return;
    const hash = decodeURIComponent(window.location.hash.slice(1));
    const frame = requestAnimationFrame(() =>
      document.getElementById(hash)?.scrollIntoView({ block: "center" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [loading, products]);
  const groups = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of products) {
      const key = p.section || t("marketplace.catalog.otherSection");
      map.set(key, [...(map.get(key) || []), p]);
    }
    return Array.from(map.entries());
  }, [products, t]);
  const handleAdd = (product: Product) => {
    if (product.kind === 'SERVICE') return;
    if (!add(business, product)) {
      setPendingProduct(product);
      return;
    }
    notifySuccess(t("marketplace.cart.added", { name: product.name }));
  };
  const confirmStoreChange = () => {
    if (!pendingProduct) return;
    // Recheck the current cart in case it changed while the dialog was open.
    if (!add(business, pendingProduct)) replaceWith(business, pendingProduct);
    notifySuccess(t("marketplace.cart.added", { name: pendingProduct.name }));
    setPendingProduct(null);
  };
  const inThisCart = cartBusiness?.id === business.id ? items : [];
  const food = business.businessType === "RESTAURANT";
  if (loading)
    return (
      <div className="py-8">
        <LoadingSpinner />
      </div>
    );
  if (failed) return <ErrorMessage onRetry={load} />;
  if (!products.length)
    return (
      <div className="surface-card flex flex-col items-center gap-3 p-8 text-center text-sm text-gray-600">
        <Package className="h-8 w-8 text-primary-300" />
        {t("marketplace.catalog.empty")}
      </div>
    );
  const words = normalize(search.trim()).split(/\s+/).filter(Boolean);
  const filtered = groups
    .filter(([name]) => !section || section === name)
    .map(
      ([name, list]) =>
        [
          name,
          list.filter((p) =>
            words.every((word) =>
              normalize(p.name + " " + (p.description || "")).includes(word),
            ),
          ),
        ] as const,
    )
    .filter(([, list]) => list.length);
  return (
    <div className="space-y-5">
      <div>
        <div className="relative max-w-xl">
          <Search
            className="absolute left-3 top-3.5 h-4 w-4 text-gray-500"
            aria-hidden="true"
          />
          <input
            type="search"
            className="input-field pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t("web.visual.catalog.search")}
            placeholder={t("web.visual.catalog.search")}
          />
        </div>
        {groups.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              className={
                "filter-chip " +
                (!section
                  ? "border-primary-600 bg-primary-50 text-primary-700"
                  : "")
              }
              onClick={() => setSection("")}
              aria-pressed={!section}
            >
              {t("web.visual.catalog.all")}
            </button>
            {groups.map(([name]) => (
              <button
                type="button"
                key={name}
                className={
                  "filter-chip " +
                  (section === name
                    ? "border-primary-600 bg-primary-50 text-primary-700"
                    : "")
                }
                onClick={() => setSection(name)}
                aria-pressed={section === name}
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </div>
      {!filtered.length && (
        <p role="status" className="surface-card p-6 text-sm text-gray-600">
          {t("web.visual.catalog.emptySearch")}
        </p>
      )}
      {filtered.map(([name, list]) => (
        <section key={name}>
          <h2 className="mb-3 text-base font-bold text-gray-900">{name}</h2>
          <div
            className={
              food
                ? "grid gap-3 md:grid-cols-2"
                : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
            }
          >
            {list.map((product) => {
              const inCart = inThisCart.find((i) => i.productId === product.id);
              const soldOut = product.trackStock && product.stock <= 0;
              const before = toNumber(product.compareAtPrice);
              const price = toNumber(product.price);
              const controls = product.kind === 'SERVICE' ? (
                whatsappUrl(business.whatsapp) ? <a className="btn-primary w-full px-2 text-xs" href={whatsappUrl(business.whatsapp)! + '?text=' + encodeURIComponent(t('marketplace.catalog.serviceMessage', { name: product.name }))} target="_blank" rel="noopener noreferrer"><MessageSquare className="h-4 w-4 shrink-0"/>{t('marketplace.catalog.requestService')}</a>
                : <Link className="btn-primary w-full px-2 text-xs" href={'/messages/' + business.userId}><MessageSquare className="h-4 w-4 shrink-0"/>{t('marketplace.catalog.requestService')}</Link>
              ) : soldOut ? (
                <button className="btn-secondary w-full text-xs" disabled>
                  {t("marketplace.catalog.soldOut")}
                </button>
              ) : inCart ? (
                <div className="flex min-h-11 items-center justify-between rounded-xl border border-primary-200 bg-primary-50">
                  <button
                    type="button"
                    className="icon-button text-primary-700"
                    onClick={() => setQuantity(product.id, inCart.quantity - 1)}
                    aria-label={t("web.visual.catalog.decrease", {
                      name: product.name,
                    })}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span
                    className="min-w-6 text-center text-sm font-semibold"
                    aria-live="polite"
                    aria-label={t("web.visual.catalog.quantity", {
                      name: product.name,
                    })}
                  >
                    {inCart.quantity}
                  </span>
                  <button
                    type="button"
                    className="icon-button text-primary-700 disabled:opacity-30"
                    disabled={inCart.quantity >= inCart.maxQuantity}
                    onClick={() => setQuantity(product.id, inCart.quantity + 1)}
                    aria-label={t("web.visual.catalog.increase", {
                      name: product.name,
                    })}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-primary w-full px-2 text-xs"
                  onClick={() => handleAdd(product)}
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  {t("marketplace.catalog.add")}
                </button>
              );
              return (
                <article
                  id={"product-" + product.id}
                  key={product.id}
                  className={
                    "surface-card scroll-mt-36 target:ring-2 target:ring-accent-400 " +
                    (food ? "flex gap-3 p-3" : "flex flex-col")
                  }
                >
                  <button
                    type="button"
                    onClick={() => product.images.length && setPhoto(product)}
                    disabled={!product.images.length}
                    aria-label={t("web.visual.catalog.viewProduct", {
                      name: product.name,
                    })}
                    className={
                      "group relative overflow-hidden bg-gray-100 " +
                      (food
                        ? "h-28 w-28 shrink-0 rounded-xl"
                        : "aspect-square w-full")
                    }
                  >
                    <SafeImage
                      src={product.images[0]}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {product.images.length > 0 && (
                      <span className="absolute bottom-1.5 right-1.5 rounded-lg bg-white/90 p-1 text-gray-700">
                        <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                  <div
                    className={
                      "flex min-w-0 flex-1 flex-col " + (food ? "" : "p-3")
                    }
                  >
                    <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-gray-900">
                      {product.name}
                    </h3>
                    <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                      <span className="text-base font-bold text-primary-800">
                        {formatPrice(price)}
                      </span>
                      {before > price && (
                        <s className="text-xs text-gray-500">
                          {formatPrice(before)}
                        </s>
                      )}
                    </div>
                    {product.unit !== "UN" && (
                      <span className="text-xs text-gray-600">
                        / {t(`marketplace.unit.${product.unit}`)}
                      </span>
                    )}
                    <div className="mt-auto pt-3">{controls}</div>
                    {product.description && (
                      <details className="mt-2 text-xs text-gray-600">
                        <summary className="min-h-11 cursor-pointer py-3 font-medium">
                          {t("web.visual.catalog.details")}
                        </summary>
                        <p className="whitespace-pre-line pb-2 leading-relaxed">
                          {product.description}
                        </p>
                      </details>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
      {inThisCart.length > 0 && (
        <div data-cart-dock className="cart-dock">
          <div className="page-container">
            <Link
              href="/cart"
              className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-primary-700 px-4 py-3 text-white transition-colors hover:bg-primary-800"
            >
              <span className="flex items-center gap-2 text-sm">
                <ShoppingCart className="h-5 w-5 shrink-0" aria-hidden="true" />
                {t("marketplace.order.itemsCount", {
                  count: cartCount(inThisCart),
                })}
                <strong>{formatPrice(cartSubtotal(inThisCart))}</strong>
              </span>
              <span className="flex items-center gap-2 text-xs font-semibold">
                <span className="hidden sm:inline">
                  {t("marketplace.cart.viewCart")}
                </span>
                <ArrowRight className="h-5 w-5" />
              </span>
            </Link>
          </div>
        </div>
      )}
      {pendingProduct && (
        <ReplaceCartDialog
          currentStore={cartBusiness?.name || t("marketplace.cart.title")}
          nextStore={business.name}
          itemCount={cartCount(items)}
          product={pendingProduct}
          onCancel={() => setPendingProduct(null)}
          onConfirm={confirmStoreChange}
        />
      )}
      {photo && (
        <ImageDialog
          images={photo.images}
          title={photo.name}
          onClose={() => setPhoto(null)}
        />
      )}
    </div>
  );
}
