"use client";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { SafeImage } from "@/components/common/SafeImage";
import { formatPrice, toNumber } from "@/lib/utils";
import type { ProductHit } from "@/types";
export function ProductCard({
  product,
  showBusiness = true,
}: {
  product: ProductHit;
  showBusiness?: boolean;
}) {
  const { t } = useTranslation();
  const price = toNumber(product.price),
    before = toNumber(product.compareAtPrice);
  const discount = before > price ? Math.floor((1 - price / before) * 100) : 0;
  const soldOut = product.trackStock && product.stock <= 0;
  return (
    <Link
      href={"/businesses/" + product.business.slug + "#product-" + product.id}
      className={
        "portal-product " + (!showBusiness ? "portal-product-store" : "")
      }
    >
      <div className="portal-product-image">
        <SafeImage
          src={product.images[0]}
          alt={product.name}
          className="h-full w-full object-cover"
        />
        {discount > 0 && <span className="portal-discount">−{discount}%</span>}
      </div>
      <div className="portal-product-body">
        <h3>{product.name}</h3>
        {showBusiness && (
          <p className="portal-product-business">{product.business.name}</p>
        )}
        <div
          className={
            "portal-product-price" +
            (price >= 1000 ? " portal-price-large" : "")
          }
        >
          <strong>{formatPrice(price)}</strong>
          {before > price && <s>{formatPrice(before)}</s>}
        </div>
        {soldOut ? (
          <span className="text-xs text-gray-500">
            {t("marketplace.catalog.soldOut")}
          </span>
        ) : (
          showBusiness && (
            <span className="portal-product-action">
              {product.kind === "SERVICE" ? t("marketplace.catalog.viewService") : t("web.reference.viewOffer")}
            </span>
          )
        )}
      </div>
    </Link>
  );
}
