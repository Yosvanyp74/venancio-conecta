"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Utensils,
  ShoppingBag,
  Wrench,
  Megaphone,
  House,
  Calendar,
  Ticket,
  Briefcase,
  Search,
  Cross,
} from "lucide-react";
import { cityPhoto } from "@/lib/cityPhoto";
import { useNow } from "@/lib/hooks/useUtilities";
const ACCESS = [
  {
    key: "eat",
    icon: Utensils,
    href: "/businesses?type=RESTAURANT",
    color: "food",
  },
  { key: "buy", icon: ShoppingBag, href: "/shopping", color: "shopping" },
  {
    key: "services",
    icon: Wrench,
    href: "/businesses?type=SERVICE",
    color: "service",
  },
  {
    key: "classifieds",
    icon: Megaphone,
    href: "/listings",
    color: "classified",
  },
  { key: "homes", icon: House, href: "/categories/inmuebles", color: "home" },
  { key: "festivals", icon: Calendar, href: "/events", color: "events" },
  { key: "useful", icon: Cross, href: "/utilities", color: "useful" },
  { key: "promotions", icon: Ticket, href: "/offers", color: "offers" },
  { key: "jobs", icon: Briefcase, href: "/jobs", color: "jobs" },
];
const CATEGORIES = [
  { key: "fashion", emoji: "👕", href: "/categories/ropa-accesorios" },
  { key: "food", emoji: "🍔", href: "/businesses?type=RESTAURANT" },
  { key: "home", emoji: "🛋️", href: "/categories/hogar-muebles" },
  { key: "homes", emoji: "🏠", href: "/categories/inmuebles" },
  { key: "sports", emoji: "👟", href: "/categories/deportes" },
  { key: "technology", emoji: "📱", href: "/categories/electronica" },
  { key: "vehicles", emoji: "🚗", href: "/categories/vehiculos" },
  { key: "services", emoji: "🔧", href: "/categories/servicios" },
];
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
      {CATEGORIES.map((c) => (
        <Link href={c.href} key={c.key}>
          <span aria-hidden="true">{c.emoji}</span>
          <span>{t(`web.reference.${c.key}`)}</span>
        </Link>
      ))}
      <Link href="/categories">
        <span aria-hidden="true">⠿</span>
        <span>{t("web.reference.moreCategories")}</span>
      </Link>
    </nav>
  );
}
export function HomeHero({
  cityName,
  businesses,
  offers,
  listings,
  open,
}: {
  cityName: string;
  businesses?: number;
  offers?: number;
  listings?: number;
  open?: number;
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
      href: "/offers",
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
            <p className="portal-our-city">
              <span>{t("web.reference.ourCity")}</span>
              <span>{t("web.reference.ourPeople")}</span>
              <i />
              <span aria-hidden="true">♡</span>
            </p>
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
          <div className="portal-suggestions">
            {["pharmacy", "market", "clothes", "gym"].map((key) => (
              <Link
                key={key}
                href={
                  "/search?q=" + encodeURIComponent(t(`web.reference.${key}`))
                }
              >
                {t(`web.reference.${key}`)}
              </Link>
            ))}
          </div>
          <div className="portal-live-counts">
            <Link href="/businesses?open=1">
              <span aria-hidden="true">●</span>
              <strong>{open ?? "—"}</strong> {t("web.reference.openCount")}
            </Link>
            <Link href="/offers">
              <strong>{offers ?? "—"}</strong>{" "}
              {t("web.reference.promotionsToday")}
            </Link>
            <a href="#today">📣 {t("web.reference.todaySummary")} →</a>
          </div>
        </div>
      </section>
      <section className="portal-mobile-explore">
        <h2>{t("web.reference.explore")}</h2>
        <nav aria-label={t("web.reference.explore")}>
          {ACCESS.map(({ key, icon: Icon, href, color }) => (
            <Link
              key={key}
              href={href}
              className={"portal-access portal-access-" + color}
            >
              <span className="portal-access-icon">
                <Icon size={15} />
              </span>
              <span>{t(`web.reference.${key}`)}</span>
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
