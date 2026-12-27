"use client";

import { useEffect, useId, useRef } from "react";
import { ArrowDown, ShoppingBag, Store, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SafeImage } from "@/components/common/SafeImage";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types";

type Props = {
  currentStore: string;
  nextStore: string;
  itemCount: number;
  product: Product;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ReplaceCartDialog({
  currentStore,
  nextStore,
  itemCount,
  product,
  onCancel,
  onConfirm,
}: Props) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const keepButton = useRef<HTMLButtonElement>(null);
  const titleId = useId(),
    descriptionId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    keepButton.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);
  const close = () => ref.current?.close();
  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="cart-switch-dialog"
    >
      <div className="relative p-6 sm:p-7">
        <button
          type="button"
          onClick={close}
          className="icon-button absolute right-3 top-3"
          aria-label={t("common.actions.close")}
        >
          <X className="h-5 w-5" />
        </button>
        <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-sm">
          <ShoppingBag className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2
          id={titleId}
          className="pr-6 text-xl font-bold tracking-tight text-gray-900"
        >
          {t("web.cartSwitch.title")}
        </h2>
        <p
          id={descriptionId}
          className="mt-2 text-sm leading-relaxed text-gray-500"
        >
          {t("web.cartSwitch.description")}
        </p>
        <div className="mt-5 rounded-2xl border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center gap-3">
            <Store
              className="h-5 w-5 shrink-0 text-gray-400"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-gray-500">
                {t("web.cartSwitch.current")}
              </p>
              <p className="break-words text-sm font-semibold text-gray-800">
                {currentStore}
              </p>
              <p className="mt-0.5 text-xs text-gray-500">
                {t("marketplace.order.itemsCount", { count: itemCount })}
              </p>
            </div>
          </div>
        </div>
        <div className="flex justify-center py-2">
          <ArrowDown className="h-4 w-4 text-primary-500" aria-hidden="true" />
        </div>
        <div className="rounded-2xl border border-primary-200 bg-primary-50 p-4">
          <p className="text-[11px] font-medium text-primary-700">
            {t("web.cartSwitch.next")}
          </p>
          <p className="break-words text-sm font-bold text-primary-900">
            {nextStore}
          </p>
          <div className="mt-3 flex items-center gap-3 border-t border-primary-100 pt-3">
            <SafeImage
              src={product.images[0]}
              alt=""
              className="h-12 w-12 shrink-0 rounded-lg bg-white object-cover"
            />
            <div className="min-w-0">
              <p className="line-clamp-2 text-xs font-medium leading-4 text-gray-700">
                {product.name}
              </p>
              <p className="mt-1 text-sm font-bold text-primary-800">
                {formatPrice(Number(product.price))}
              </p>
            </div>
          </div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-gray-500">
          {t("web.cartSwitch.notice")}
        </p>
      </div>
      <div className="cart-switch-actions border-t border-gray-100 bg-gray-50 px-6 py-4 sm:px-7">
        <button
          type="button"
          ref={keepButton}
          autoFocus
          className="btn-secondary"
          onClick={close}
        >
          {t("web.cartSwitch.keep")}
        </button>
        <button type="button" className="btn-primary" onClick={onConfirm}>
          {t("web.cartSwitch.replace")}
        </button>
      </div>
    </dialog>
  );
}
