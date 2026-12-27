"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { cityPhoto } from "@/lib/cityPhoto";
import { useNow } from "@/lib/hooks/useUtilities";
import { HOME_ACCESS, HomeAccessIcon } from "./homeAccess";
export function CategoryStrip({ bottom = false }: { bottom?: boolean }) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("web.reference.explore")}
      className={
        bottom
          ? "portal-category-strip portal-category-bottom"
          : "portal-category-strip"
      }
    >
      {bottom && (
        <span className="portal-quick-label">{t("web.reference.quick")}</span>
      )}
      {HOME_ACCESS.map((item) => (
        <Link href={item.href} key={item.key}>
          <HomeAccessIcon item={item} />
          <span>{t(`web.exploreAccess.${item.key}`)}</span>
        </Link>
      ))}
    </nav>
  );
}
export function HomeHero({
  cityName,
  businesses,
  offers,
  listings,
}: {
  cityName: string;
  businesses?: number;
  offers?: number;
  listings?: number;
}) {
  const { t } = useTranslation(),
    router = useRouter(),
    now = useNow();
  const [query, setQuery] = useState("");
  const hour = Number(
    new Intl.DateTimeFormat("en", {
      timeZone: "America/Sao_Paulo",
      hour: "numeric",
      hourCycle: "h23",
    }).format(now),
  );
  const greeting =
    hour < 12
      ? "greetingMorning"
      : hour < 18
        ? "greetingAfternoon"
        : "greetingEvening";
  const stats = [
    {
      href: "/businesses",
      icon: "🏪",
      value: businesses,
      title: "businesses",
      hint: "inCity",
    },
    {
      href: "/shopping?onSale=1",
      icon: "🏷️",
      value: offers,
      title: "offerStat",
      hint: "available",
    },
    {
      href: "/listings",
      icon: "📣",
      value: listings,
      title: "classifieds",
      hint: "published",
    },
  ];
  return (
    <>
      <section className="portal-mobile-hero">
        <div className="portal-mobile-city-photo">
          {cityPhoto && <img src={cityPhoto} alt="" />}
        </div>
        <div className="portal-mobile-hero-shade" />
        <div className="portal-mobile-hero-content">
          <div className="portal-mobile-welcome">
            <div>
              <p className="portal-greeting" suppressHydrationWarning>
                {t(`web.reference.${greeting}`)}
              </p>
              <h1>{t("web.reference.welcome", { city: cityName })}</h1>
              <p className="portal-mobile-subtitle">
                {t("web.reference.heroSubtitle")}
              </p>
            </div>
          </div>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim())
                router.push("/search?q=" + encodeURIComponent(query.trim()));
            }}
            className="portal-hero-search"
          >
            <span aria-hidden="true">🔍</span>
            <input
              type="search"
              aria-label={t("web.reference.search")}
              placeholder={t("web.reference.search")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button aria-label={t("common.home.heroSearchButton")}>
              <Search size={18} />
            </button>
          </form>
        </div>
      </section>
      <section className="portal-mobile-explore">
        <h2>{t("web.reference.explore")}</h2>
        <nav aria-label={t("web.reference.explore")}>
          {HOME_ACCESS.map((item) => (
            <Link key={item.key} href={item.href} className="portal-access">
              <HomeAccessIcon item={item} />
              <span>{t(`web.exploreAccess.${item.key}`)}</span>
            </Link>
          ))}
        </nav>
      </section>
      <div className="portal-desktop-intro">
        <section className="portal-desktop-hero">
          {cityPhoto && (
            <img
              src={cityPhoto}
              alt={t("common.home.photoAlt", { city: cityName })}
            />
          )}
          <div className="portal-desktop-hero-shade" />
          <div className="portal-desktop-hero-content">
            <div>
              <h1>
                {t("web.reference.desktopTitle")}
                <br />
                <span>{t("web.reference.desktopAccent")}</span>
              </h1>
              <p>{t("web.reference.desktopSubtitle")}</p>
            </div>
            <div className="portal-stats">
              {stats.map((x) => (
                <Link href={x.href} key={x.href}>
                  <span aria-hidden="true">{x.icon}</span>
                  <strong>{x.value ?? "—"}</strong>
                  <b>{t(`web.reference.${x.title}`)}</b>
                  <small>{t(`web.reference.${x.hint}`)}</small>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <CategoryStrip />
      </div>
    </>
  );
}
