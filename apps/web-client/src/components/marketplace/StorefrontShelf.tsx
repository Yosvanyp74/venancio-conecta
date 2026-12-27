"use client";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { SafeImage } from "@/components/common/SafeImage";
import { HorizontalRail } from "@/components/common/HorizontalRail";
import { OpenBadge } from "@/components/businesses/OpenBadge";
import { ProductCard } from "./ProductCard";
import type { BusinessStorefront } from "@/types";
export function StorefrontShelf({
  storefront,
}: {
  storefront: BusinessStorefront;
}) {
  const { business, products } = storefront;
  const { t } = useTranslation();
  if (!products.length) return null;
  return (
    <section className="portal-storefront">
      <Link
        href={"/businesses/" + business.slug}
        className="portal-store-banner"
      >
        <SafeImage
          src={business.coverImage}
          alt=""
          className="portal-store-cover"
        />
        <span className="portal-store-tint" />
        <SafeImage
          src={business.logo || business.coverImage}
          alt=""
          className="portal-store-logo"
        />
        <div className="portal-store-name">
          <h3>{business.name}</h3>
          <OpenBadge status={business.openStatus} />
        </div>
        <span className="portal-view-store">
          {t("web.visual.shopping.viewStore")} →
        </span>
      </Link>
      <HorizontalRail label={business.name}>
        {products.map((p) => (
          <div className="portal-store-product" key={p.id}>
            <ProductCard product={{ ...p, business }} showBusiness={false} />
          </div>
        ))}
      </HorizontalRail>
    </section>
  );
}
