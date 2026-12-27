"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
export function MobileNav() {
  const pathname = usePathname(),
    { t } = useTranslation();
  const items = [
    {
      href: "/",
      icon: "🏠",
      label: t("web.visual.nav.home"),
      active: pathname === "/",
    },
    {
      href: "/search",
      icon: "🔍",
      label: t("web.visual.nav.explore"),
      active: pathname.startsWith("/search"),
    },
    {
      href: "/shopping",
      icon: "🏪",
      label: t("web.reference.stores"),
      active: /^\/(shopping|businesses|offers)/.test(pathname),
    },
    {
      href: "/events",
      icon: "📅",
      label: t("web.reference.festivals"),
      active: pathname.startsWith("/events"),
    },
    {
      href: "/profile",
      icon: "👤",
      label: t("web.visual.nav.profile"),
      active: /^\/(profile|orders|login|register)/.test(pathname),
    },
  ];
  return (
    <nav
      data-mobile-nav
      aria-label={t("web.visual.nav.mobile")}
      className="portal-bottom-nav"
    >
      <div>
        {items.map((x) => (
          <Link
            key={x.href}
            href={x.href}
            aria-current={x.active ? "page" : undefined}
            className={x.active ? "is-active" : ""}
          >
            <span aria-hidden="true">{x.icon}</span>
            <span>{x.label}</span>
          </Link>
        ))}
      </div>
      <Link
        href="/listings/create"
        className="portal-publish-float"
        aria-label={t("common.actions.publish")}
      >
        ＋
      </Link>
    </nav>
  );
}
