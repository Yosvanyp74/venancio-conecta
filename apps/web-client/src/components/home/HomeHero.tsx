"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { citiesApi } from "@/lib/api/cities";
import { API_URL, CITY_SLUG } from "@/lib/utils/constants";
import { cityHeroAppearance, cityHeroImageUrl } from "../../../../../packages/brand/cityHero";
import { useNow } from "@/lib/hooks/useUtilities";
import { CityHeroPhoto } from "./CityHeroPhoto";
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
export function HomeHero({ cityName }: { cityName: string }) {
  const { t } = useTranslation(),
    router = useRouter(),
    now = useNow();
  const { data: city } = useQuery({ queryKey: ['city', 'current', CITY_SLUG], queryFn: () => citiesApi.bySlug(CITY_SLUG), staleTime: 60_000, refetchOnWindowFocus: 'always' });
  const heroCityName = city?.name ?? cityName;
  const cityPhoto = cityHeroImageUrl(city?.heroImage, API_URL);
  const mobile = cityHeroAppearance(city ?? {}, 'mobile');
  const desktop = cityHeroAppearance(city ?? {}, 'desktop');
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
  return (
    <>
      <section className="portal-city-hero portal-mobile-hero" style={{ background: mobile.background, color: mobile.color }}>
        {cityPhoto && <CityHeroPhoto src={cityPhoto} city={city ?? {}} mode="mobile" />}
        <div className="portal-city-hero-shade" style={{ background: mobile.shade }} />
        <div className="portal-mobile-hero-content">
          <div className="portal-mobile-welcome">
            <div>
              <p className="portal-greeting" suppressHydrationWarning>
                {t(`web.reference.${greeting}`)}
              </p>
              <h1>{t("web.reference.welcome", { city: heroCityName })}</h1>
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
        <section className={"portal-city-hero portal-desktop-hero" + (!cityPhoto ? " portal-hero-no-photo" : "")} style={{ background: desktop.background, color: desktop.color }}>
          {cityPhoto && (
            <CityHeroPhoto src={cityPhoto} city={city ?? {}} mode="desktop" alt={t("common.home.photoAlt", { city: heroCityName })} />
          )}
          <div className="portal-city-hero-shade" style={{ background: desktop.shade }} />
          <div className="portal-desktop-hero-content">
            <div>
              <h1>
                {t("web.reference.desktopTitle")}
                <br />
                <span>{t("web.reference.desktopAccent")}</span>
              </h1>
              <p>{t("web.reference.desktopSubtitle")}</p>
            </div>

          </div>
        </section>
        <CategoryStrip />
      </div>
    </>
  );
}
