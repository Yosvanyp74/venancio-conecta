"use client";
import Link from "next/link";
import { Phone, MapPin, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SafeImage } from "@/components/common/SafeImage";
import type { Business } from "@/types";
export function BusinessCard({ business: b }: { business: Business }) {
  const { t } = useTranslation();
  const href = "/businesses/" + (b.slug || b.id);
  return (
    <article className="portal-business">
      <Link href={href}>
        <div className="portal-business-cover">
          <SafeImage
            src={b.coverImage || b.logo}
            alt=""
            className="h-full w-full object-cover"
          />
          {b.isFeatured && (
            <span
              className="portal-business-star"
              aria-label={t("common.listingCard.featured")}
            >
              ★
            </span>
          )}
          {b.openStatus?.isOpen && (
            <span className="portal-business-open">
              {t("common.openStatus.openNow")}
            </span>
          )}
          <SafeImage
            src={b.logo || b.coverImage}
            alt=""
            className="portal-business-logo"
          />
        </div>
        <div className="portal-business-body">
          <h3>{b.name}</h3>
          <p>{t(`mobile.enums.businessType.${b.businessType}`)}</p>
        </div>
      </Link>
      <div className="portal-business-contact">
        {b.whatsapp && (
          <a
            href={"https://wa.me/" + b.whatsapp.replace(/\D/g, "")}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={"WhatsApp" + " · " + b.name}
          >
            <MessageCircle size={15} />
          </a>
        )}
        {b.phone && (
          <a
            href={"tel:" + b.phone}
            aria-label={t("common.businessDetail.call") + " · " + b.name}
          >
            <Phone size={14} />
          </a>
        )}
        <a
          href={
            "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(b.name + ", " + b.address + ", " + b.city)
          }
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("web.reference.directions") + " · " + b.name}
        >
          <MapPin size={15} />
        </a>
      </div>
    </article>
  );
}
