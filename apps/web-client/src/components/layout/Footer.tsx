"use client";
import Link from "next/link";
import { FileText, Shield, MessageCircle, User, Building2 } from "lucide-react";
import { useTranslation } from "react-i18next";
export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="portal-footer">
      <div className="page-container">
        <p>
          © {new Date().getFullYear()} {t("common.appName")}.{" "}
          {t("common.footer.copyright")}
        </p>
        <nav aria-label={t("common.footer.support")}>
          <Link href="/terms">
            <FileText size={13} />
            {t("common.footer.links.terms")}
          </Link>
          <Link href="/privacy">
            <Shield size={13} />
            {t("common.footer.links.privacy")}
          </Link>
          <Link href="/contact">
            <MessageCircle size={13} />
            {t("common.footer.links.contact")}
          </Link>
          <Link href="/about">
            <User size={13} />
            {t("common.footer.links.about")}
          </Link>
          <Link href="/businesses/create">
            <Building2 size={13} />
            {t("common.footer.links.registerBusiness")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
