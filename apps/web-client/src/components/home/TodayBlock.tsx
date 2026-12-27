"use client";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useNow, useUtilities, formatDuty } from "@/lib/hooks/useUtilities";
import { dutiesNow } from "@/types";
import type { Business, Event } from "@/types";
export function TodayBlock({
  cityName,
  open,
  events,
  anchorId = "today",
}: {
  cityName: string;
  open: Business[];
  events: Event[];
  anchorId?: string;
}) {
  const { t, i18n } = useTranslation(),
    now = useNow(),
    { data } = useUtilities();
  const duty = data ? dutiesNow(data.duties, now)[0] : undefined;
  const timezone = data?.timezone ?? "America/Sao_Paulo";
  return (
    <section id={anchorId} className="portal-today">
      <div className="portal-today-header">
        <h2>✨ {t("web.reference.today", { city: cityName })}</h2>
        <span suppressHydrationWarning>
          {new Intl.DateTimeFormat(
            i18n.language.startsWith("es") ? "es" : "pt-BR",
            { timeZone: timezone, day: "numeric", month: "short" },
          ).format(now)}
        </span>
      </div>
      <div className="portal-today-row">
        <span aria-hidden="true">✚</span>
        <Link href="/utilities">
          <strong>
            {duty ? duty.pharmacy.name : t("web.visual.today.useful")}
          </strong>
          <p>
            {duty
              ? t("mobile.utilities.until", {
                  date: formatDuty(duty.endsAt, timezone),
                })
              : t("common.home.onCallEmpty")}
          </p>
        </Link>
        {duty?.pharmacy.phone && (
          <a
            className="portal-today-call"
            href={"tel:" + duty.pharmacy.phone}
            aria-label={t("common.businessDetail.call")}
          >
            ☎
          </a>
        )}
      </div>
      {open[0] && (
        <Link className="portal-today-row" href="/businesses?open=1">
          <span aria-hidden="true">🕒</span>
          <div>
            <strong>{t("common.home.openNow")}</strong>
            <p>{open[0].name}</p>
          </div>
        </Link>
      )}
      {events[0] && (
        <Link className="portal-today-row" href={"/events/" + events[0].id}>
          <span aria-hidden="true">📅</span>
          <div>
            <strong>{events[0].title}</strong>
            <p>
              {new Intl.DateTimeFormat(
                i18n.language.startsWith("es") ? "es" : "pt-BR",
                { day: "numeric", month: "short", timeZone: timezone },
              ).format(new Date(events[0].startDate))}
            </p>
          </div>
        </Link>
      )}
      <Link className="portal-today-more" href="/utilities">
        {t("common.home.quickAccess.utilities")} →
      </Link>
    </section>
  );
}
