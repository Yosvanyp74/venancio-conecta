"use client";
import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useQueries } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AdBanner } from "@/components/ads/AdBanner";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { HorizontalRail } from "@/components/common/HorizontalRail";
import { HomeHero, CategoryStrip } from "@/components/home/HomeHero";
import { HomeSection } from "@/components/home/HomeSection";
import { TodayBlock } from "@/components/home/TodayBlock";
import { StorefrontShelf } from "@/components/marketplace/StorefrontShelf";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { BusinessCard } from "@/components/businesses/BusinessCard";
import { EventCard } from "@/components/events/EventCard";
import { JobCard } from "@/components/jobs/JobCard";
import { ListingCard } from "@/components/listings/ListingCard";
import { CouponCard } from "@/components/coupons/CouponCard";
import { SafeImage } from "@/components/common/SafeImage";
import { businessesApi } from "@/lib/api/businesses";
import { couponsApi } from "@/lib/api/coupons";
import { eventsApi } from "@/lib/api/events";
import { jobsApi } from "@/lib/api/jobs";
import { listingsApi } from "@/lib/api/listings";
import { productsApi } from "@/lib/api/marketplace";
import { useCityName } from "@/lib/hooks/useCityName";
import type { Coupon } from "@/types";
export default function HomePage() {
  const { t, i18n } = useTranslation(),
    { cityName } = useCityName();
  const [tab, setTab] = useState<"shopping" | "classifieds" | "news">(
    "shopping",
  );
  const [filter, setFilter] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [
    storefronts,
    listings,
    businesses,
    open,
    events,
    offers,
    coupons,
    jobs,
  ] = useQueries({
    queries: [
      {
        queryKey: ["home", "storefronts", "reference"],
        queryFn: () => productsApi.storefronts({ limit: 12 }),
      },
      {
        queryKey: ["home", "listings", i18n.language],
        queryFn: () => listingsApi.getAll({ limit: 12 }),
      },
      {
        queryKey: ["home", "businesses", "reference"],
        queryFn: () => businessesApi.getAll({ status: "VERIFIED", limit: 12 }),
      },
      {
        queryKey: ["home", "open"],
        queryFn: () =>
          businessesApi.getAll({
            status: "VERIFIED",
            openNow: "true",
            limit: 3,
          }),
      },
      {
        queryKey: ["home", "events", i18n.language],
        queryFn: () => eventsApi.getAll({ limit: 3, upcoming: true }),
      },
      {
        queryKey: ["home", "offers", "reference"],
        queryFn: () => productsApi.onSale(12),
      },
      {
        queryKey: ["home", "coupons"],
        queryFn: (): Promise<{ data: Coupon[] }> =>
          couponsApi.getAll({ active: "true", limit: 3 }),
      },
      {
        queryKey: ["home", "jobs", i18n.language],
        queryFn: () => jobsApi.getAll({ limit: 4 }),
      },
    ],
  });
  const failed = [
    storefronts,
    listings,
    businesses,
    open,
    events,
    offers,
    coupons,
    jobs,
  ].filter((q) => q.isError);
  const clean = (x: string) =>
    x
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const query = clean(search);
  const shelves = (storefronts.data?.data ?? []).filter(
    (s) =>
      (!filter || s.business.businessType === filter) &&
      (!openOnly || s.business.openStatus?.isOpen) &&
      (!query ||
        clean(
          s.business.name + " " + s.products.map((p) => p.name).join(" "),
        ).includes(query)),
  );
  const listingData = listings.data?.data ?? [];
  const filteredListings = listingData.filter(
    (l) => !query || clean(l.title).includes(query),
  );
  const eventData = events.data?.data ?? [];
  const businessSection = (
    <HomeSection
      title={"★ " + t("web.reference.featured")}
      more={{ href: "/businesses", label: t("common.home.seeAll") }}
    >
      <HorizontalRail label={t("web.reference.featured")}>
        {businesses.data?.data.map((b) => (
          <div className="portal-business-width" key={b.id}>
            <BusinessCard business={b} />
          </div>
        ))}
      </HorizontalRail>
    </HomeSection>
  );
  const offersSection = (offers.data?.data.length ?? 0) > 0 && (
    <HomeSection
      title={"🛍️ " + t("web.reference.shoppingOffers")}
      more={{ href: "/offers", label: t("common.home.seeAll") }}
    >
      <HorizontalRail label={t("web.reference.shoppingOffers")}>
        {offers.data!.data.map((p) => (
          <div className="portal-offer-width" key={p.id}>
            <ProductCard product={p} />
          </div>
        ))}
      </HorizontalRail>
    </HomeSection>
  );
  const listingSection = (
    <HomeSection
      title={"🔥 " + t("web.reference.recent")}
      more={{ href: "/listings", label: t("common.home.seeAll") }}
    >
      <HorizontalRail label={t("web.reference.recent")}>
        {listingData.map((l) => (
          <div className="portal-listing-width" key={l.id}>
            <ListingCard listing={l} compact />
          </div>
        ))}
      </HorizontalRail>
    </HomeSection>
  );
  const newsSection = (
    <>
      {(jobs.data?.data.length ?? 0) > 0 && (
        <HomeSection
          title={"💼 " + t("common.home.jobsTitle")}
          more={{ href: "/jobs", label: t("common.home.seeAll") }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {jobs
              .data!.data.filter(
                (j) => !query || clean(j.title).includes(query),
              )
              .map((j) => (
                <JobCard key={j.id} job={j} />
              ))}
          </div>
        </HomeSection>
      )}
      {eventData.length > 0 && (
        <HomeSection
          title={"📅 " + t("common.home.nextEvents")}
          more={{ href: "/events", label: t("common.home.seeAll") }}
        >
          <HorizontalRail label={t("common.home.nextEvents")}>
            {eventData
              .filter((e) => !query || clean(e.title).includes(query))
              .map((e) => (
                <div className="w-64 shrink-0" key={e.id}>
                  <EventCard event={e} />
                </div>
              ))}
          </HorizontalRail>
        </HomeSection>
      )}
      {(coupons.data?.data.length ?? 0) > 0 && (
        <HomeSection
          title={"🎟️ " + t("web.reference.coupons")}
          more={{ href: "/coupons", label: t("common.home.seeCoupons") }}
        >
          <HorizontalRail label={t("web.reference.coupons")}>
            {coupons
              .data!.data.filter(
                (c) => !query || clean(c.title).includes(query),
              )
              .map((c) => (
                <div key={c.id} className="w-64 shrink-0">
                  <CouponCard coupon={c} />
                </div>
              ))}
          </HorizontalRail>
        </HomeSection>
      )}
    </>
  );
  const advertise = (
    <Link href="/businesses/create" className="portal-advertise-card">
      <div>
        <h2>{t("web.reference.advertiseTitle")}</h2>
        <p>{t("web.reference.advertiseSubtitle")}</p>
        <span>{t("web.reference.advertiseNow")}</span>
      </div>
      <div aria-hidden="true" className="portal-advertise-art">
        <svg className="portal-phone-art" viewBox="0 0 100 110" fill="none">
          <circle cx="72" cy="54" r="42" fill="currentColor" opacity=".12" />
          <rect x="55" y="9" width="37" height="89" rx="9" fill="#d1fae5" />
          <rect x="59" y="16" width="29" height="72" rx="3" fill="white" />
          <rect x="62" y="22" width="23" height="11" fill="#047857" />
          <path d="M62 33h23v9H62z" fill="#6ee7b7" />
          <path d="M62 33h6v9h-6zm12 0h5v9h-5" fill="#10b981" />
          <rect x="65" y="46" width="17" height="22" rx="2" fill="#a7f3d0" />
          <rect x="71" y="53" width="6" height="15" rx="1" fill="#047857" />
          <rect x="64" y="75" width="19" height="3" rx="1.5" fill="#a7f3d0" />
          <rect x="67" y="92" width="13" height="2" rx="1" fill="#6ee7b7" />
          <path d="m9 49 22-12v31L9 57z" fill="#a7f3d0" />
          <rect x="4" y="48" width="8" height="12" rx="2" fill="#d1fae5" />
          <path d="m15 61 8 4 4 13-8-3z" fill="#6ee7b7" />
          <path
            d="M37 44q9 10 0 20m6-25q13 15 0 29"
            stroke="#6ee7b7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect
            x="15"
            y="85"
            width="18"
            height="12"
            rx="3"
            fill="#6ee7b7"
            opacity=".7"
          />
          <path d="M19 89h10m-10 4h6" stroke="#047857" strokeWidth="2" />
          <path d="M43 85c-5-6-13 2 0 10 13-8 5-16 0-10" fill="#a7f3d0" />
        </svg>
      </div>
    </Link>
  );
  return (
    <div className="portal-home">
      <HomeHero
        cityName={cityName}
        businesses={businesses.data?.meta.total}
        offers={offers.data?.meta.total}
        listings={listings.data?.meta.total}
        open={open.data?.meta.total}
      />
      {failed.length > 0 && (
        <div className="page-container py-3">
          <ErrorMessage onRetry={() => failed.forEach((q) => q.refetch())} />
        </div>
      )}
      <div className="portal-mobile-content">
        {eventData.length > 0 && (
          <section className="portal-mobile-events">
            <div className="portal-section-heading">
              <h2>
                <span className="portal-red-dot" />
                {t("web.reference.eventsCity", { city: cityName })}
              </h2>
              <Link href="/events" className="portal-more">
                {t("common.home.seeAll")} →
              </Link>
            </div>
            <HorizontalRail label={t("common.home.nextEvents")}>
              {eventData.map((e) => (
                <Link
                  key={e.id}
                  href={"/events/" + e.id}
                  className="portal-event-teaser"
                >
                  <SafeImage
                    src={e.coverImage}
                    alt=""
                    className="h-full w-[86px] shrink-0 object-cover"
                  />
                  <div>
                    <small>
                      {new Intl.DateTimeFormat(
                        i18n.language.startsWith("es") ? "es" : "pt-BR",
                        {
                          day: "numeric",
                          month: "short",
                          timeZone: "America/Sao_Paulo",
                        },
                      ).format(new Date(e.startDate))}
                    </small>
                    <h3>{e.title}</h3>
                  </div>
                </Link>
              ))}
            </HorizontalRail>
          </section>
        )}
        <div className="portal-feed-controls">
          <div
            role="group"
            aria-label={t("web.visual.nav.sections")}
            className="portal-feed-tabs"
          >
            {(
              [
                {
                  key: "shopping",
                  emoji: "🛍️",
                  label: t("web.reference.shopping"),
                },
                {
                  key: "classifieds",
                  emoji: "📣",
                  label: t("web.reference.classifieds"),
                },
                { key: "news", emoji: "📰", label: t("web.reference.news") },
              ] as const
            ).map((x) => (
              <button
                key={x.key}
                onClick={() => {
                  setTab(x.key);
                  setSearch("");
                }}
                aria-pressed={tab === x.key}
                className={tab === x.key ? "is-active" : ""}
              >
                {x.emoji} {x.label}
              </button>
            ))}
          </div>
          <label className="portal-feed-search">
            <Search size={18} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={t("web.reference.searchStore")}
              placeholder={t("web.reference.searchStore")}
            />
          </label>
          {tab === "shopping" && (
            <div className="portal-feed-filters">
              <button
                aria-pressed={!filter && !openOnly}
                className={!filter && !openOnly ? "is-active" : ""}
                onClick={() => {
                  setFilter("");
                  setOpenOnly(false);
                }}
              >
                {t("web.reference.all")}
              </button>
              <button
                aria-pressed={openOnly}
                className={openOnly ? "is-active" : ""}
                onClick={() => setOpenOnly(!openOnly)}
              >
                ● {t("web.reference.open")}
              </button>
              {[
                { type: "RESTAURANT", label: "food" },
                { type: "RETAIL", label: "retail" },
                { type: "SERVICE", label: "professional" },
              ].map((x) => (
                <button
                  key={x.type}
                  aria-pressed={filter === x.type}
                  className={filter === x.type ? "is-active" : ""}
                  onClick={() => setFilter(filter === x.type ? "" : x.type)}
                >
                  {t(`web.reference.${x.label}`)}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="portal-mobile-feed">
          {tab === "shopping" ? (
            <>
              {storefronts.isPending ? (
                <div
                  className="h-80 animate-pulse rounded-2xl bg-gray-100"
                  aria-busy="true"
                />
              ) : shelves.length ? (
                shelves.slice(0, 3).map((s) => (
                  <StorefrontShelf key={s.business.id} storefront={s} />
                ))
              ) : (
                !storefronts.isError && (
                  <p className="py-8 text-center text-sm text-gray-500">
                    {t("web.reference.empty")}
                  </p>
                )
              )}
              <Link className="portal-see-stores" href="/shopping">
                {t("web.reference.moreStores")} →
              </Link>
            </>
          ) : tab === "classifieds" ? (
            <div className="grid grid-cols-2 gap-3">
              {filteredListings.map((l) => (
                <ListingCard key={l.id} listing={l} compact />
              ))}
              {!filteredListings.length && (
                <p className="col-span-2 py-8 text-center text-sm">
                  {t("web.reference.empty")}
                </p>
              )}
            </div>
          ) : (
            newsSection
          )}
        </div>
      </div>
      <div className="portal-desktop-content page-container">
        <div className="portal-desktop-columns">
          <div className="min-w-0 space-y-4">
            {businessSection}
            {offersSection}
            {listingSection}
            {newsSection}
            <AdBanner placement="HOME" />
          </div>
          <aside className="portal-home-aside">
            <TodayBlock
              anchorId="today-desktop"
              cityName={cityName}
              open={open.data?.data ?? []}
              events={eventData}
            />
            <section className="portal-category-box">
              <div className="portal-section-heading">
                <h2>🏷️ {t("web.reference.classifieds")}</h2>
                <Link className="portal-more" href="/listings">
                  {t("common.home.seeAll")}
                </Link>
              </div>
              <Link href="/categories/inmuebles">
                🏠<strong>{t("web.reference.homes")}</strong>
              </Link>
              <Link href="/categories/vehiculos">
                🚗<strong>{t("web.reference.vehicles")}</strong>
              </Link>
            </section>
            {advertise}
          </aside>
        </div>
        <CategoryStrip bottom />
      </div>
      <div className="portal-mobile-end">
        <TodayBlock
          cityName={cityName}
          open={open.data?.data ?? []}
          events={eventData}
        />
        {advertise}
      </div>
    </div>
  );
}
