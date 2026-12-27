"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  User,
  Menu,
  X,
  Search,
  Plus,
  ShoppingCart,
  MapPin,
  Store,
  Tag,
  Calendar,
  Briefcase,
  Heart,
  Receipt,
  LogOut,
  MessageSquare,
  ChevronDown,
  Cross,
  ShoppingBag,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/lib/store/authStore";
import { notificationsApi } from "@/lib/api/notifications";
import { cartCount, useCartStore } from "@/lib/store/cartStore";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { useCityName } from "@/lib/hooks/useCityName";

export function Header() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { t } = useTranslation();
  const { cityName, cityState } = useCityName();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [unread, setUnread] = useState(0);
  const [mounted, setMounted] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const items = useCartStore((s) => s.items);
  const count = mounted ? cartCount(items) : 0;
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0);
      return;
    }
    notificationsApi
      .getUnread()
      .then((r) => setUnread(r.unreadCount ?? 0))
      .catch(() => setUnread(0));
  }, [isAuthenticated, pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuRef.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", escape);
    };
  }, [menuOpen]);
  const links = [
    { href: "/businesses", icon: Store, label: t("navigation.businesses") },
    {
      href: "/shopping",
      icon: ShoppingBag,
      label: t("web.reference.shopping"),
    },
    { href: "/shopping?onSale=1", icon: Tag, label: t("web.visual.offers.title") },
    { href: "/events", icon: Calendar, label: t("web.reference.festivals") },
    { href: "/jobs", icon: Briefcase, label: t("navigation.jobs") },
    {
      href: "/listings",
      icon: ShoppingBag,
      label: t("web.reference.classifieds"),
    },
    {
      href: "/utilities",
      icon: Cross,
      label: t("common.home.quickAccess.utilities"),
    },
  ];
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim())
      router.push("/search?q=" + encodeURIComponent(query.trim()));
  };
  const linkClass = (href: string) =>
    "inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-[13px] font-semibold transition-colors " +
    (pathname.startsWith(href)
      ? "bg-primary-50 text-primary-700"
      : "text-gray-600 hover:bg-primary-50 hover:text-primary-700");

  return (
    <header className="portal-header">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:bg-white focus:p-3"
      >
        {t("web.visual.skipContent")}
      </a>
      <div className="portal-header-inner">
        <Link href="/" className="portal-brand">
          <Image src="/logo.svg" alt="" width={38} height={38} priority />
          <span>{t("common.appName")}</span>
        </Link>
        <span className="portal-city">
          <MapPin size={13} />
          <span>
            {cityName}, {cityState}
          </span>
          <ChevronDown size={13} />
        </span>
        <form onSubmit={submit} role="search" className="portal-header-search">
          <Search size={17} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("common.header.searchPlaceholder")}
            aria-label={t("web.visual.search.label")}
          />
          <button aria-label={t("common.home.heroSearchButton")}>
            <Search size={18} />
          </button>
        </form>
        <nav
          aria-label={t("web.visual.nav.main")}
          className="portal-desktop-nav"
        >
          {links.map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname.startsWith(href) ? "page" : undefined}
            >
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="portal-header-actions">
          <Link
            href={isAuthenticated ? "/profile" : "/login"}
            className="portal-login"
          >
            {isAuthenticated ? t("web.visual.nav.profile") : t("auth.login")}
          </Link>
          <Link href="/listings/create" className="portal-advertise">
            {t("web.reference.advertise")} <span aria-hidden="true">⊕</span>
          </Link>
          {count > 0 && (
            <Link
              href="/cart"
              className="icon-button"
              aria-label={t("marketplace.cart.title")}
            >
              <ShoppingCart size={19} />
              <span className="absolute right-0 top-0 rounded-full bg-primary-600 px-1 text-[10px] text-white">
                {count}
              </span>
            </Link>
          )}
          <Link
            href={isAuthenticated ? "/notifications" : "/login"}
            className="portal-bell"
            aria-label={t("web.notifications.title")}
          >
            🔔{unread > 0 && <span />}
          </Link>
          <div ref={menuRef} className="relative">
            <button
              aria-label={t("web.visual.nav.menu")}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => setMenuOpen(!menuOpen)}
              className="icon-button portal-menu-button"
            >
              {menuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <>
                  <Menu className="h-5 w-5 xl:hidden" />
                  <User className="hidden h-5 w-5 xl:block" />
                </>
              )}
            </button>
            {menuOpen && (
              <div
                id="site-menu"
                className="absolute right-0 top-full mt-2 max-h-[70dvh] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-gray-200 bg-white p-3 shadow-lg"
              >
                <nav
                  aria-label={t("web.visual.nav.main")}
                  className="grid gap-1"
                >
                  {links.map(({ href, icon: Icon, label }) => (
                    <Link
                      key={href}
                      href={href}
                      className={linkClass(href)}
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {label}
                    </Link>
                  ))}
                </nav>
                <div className="my-2 border-t border-gray-100" />
                {isAuthenticated ? (
                  <div className="grid gap-1">
                    {[
                      {
                        href: "/profile",
                        icon: User,
                        label: t("users.myProfile"),
                      },
                      {
                        href: "/profile/listings",
                        icon: Store,
                        label: t("users.myListings"),
                      },
                      {
                        href: "/profile/favorites",
                        icon: Heart,
                        label: t("users.favorites"),
                      },
                      {
                        href: "/orders",
                        icon: Receipt,
                        label: t("marketplace.myOrders.title"),
                      },
                      {
                        href: "/messages",
                        icon: MessageSquare,
                        label: t("navigation.messages"),
                      },
                    ].map(({ href, icon: Icon, label }) => (
                      <Link
                        key={href}
                        href={href}
                        className={linkClass(href)}
                        onClick={() => setMenuOpen(false)}
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </Link>
                    ))}
                    <button
                      className="flex min-h-11 items-center gap-2 rounded-lg px-2.5 text-left text-sm text-danger"
                      onClick={async () => {
                        await logout();
                        setMenuOpen(false);
                        router.push("/");
                      }}
                    >
                      <LogOut className="h-4 w-4" />
                      {t("auth.logout")}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      className="btn-primary"
                      onClick={() => setMenuOpen(false)}
                    >
                      {t("auth.login")}
                    </Link>
                    <Link
                      href="/register"
                      className="btn-secondary"
                      onClick={() => setMenuOpen(false)}
                    >
                      {t("auth.register")}
                    </Link>
                  </div>
                )}
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <LanguageSwitcher />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
