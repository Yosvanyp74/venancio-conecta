"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X, LayoutGrid } from "lucide-react";
import { listingsApi } from "@/lib/api/listings";
import { categoriesApi } from "@/lib/api/search";
import { AdBanner } from "@/components/ads/AdBanner";
import { AttributeFields, Chips } from "@/components/listings/AttributeFields";
import { ListingCard } from "@/components/listings/ListingCard";
import { getCategoryLineIcon } from "@/components/categories/categoryLineIcons";
import { Pagination } from "@/components/common/Pagination";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { NeighborhoodSelect } from "@/components/common/NeighborhoodSelect";
import { useTranslation } from "react-i18next";
import { useListingFields } from "@/lib/hooks/useListingFields";
import {
  childCategories,
  rootCategories,
  filterLabel,
  groupedCategories,
  withField,
} from "@/types";
import type { Listing, Category } from "@/types";
import { LISTING_TYPES, CONDITIONS } from "@/lib/utils/constants";
import { notifyError } from "@/lib/notify";

export default function ListingsPage() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [listings, setListings] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const page = Number(searchParams.get("page")) || 1;
  const categoryId = searchParams.get("category") || "";
  const type = searchParams.get("type") || "";
  const condition = searchParams.get("condition") || "";
  const neighborhood = searchParams.get("neighborhood") || "";
  const search = searchParams.get("q") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  // Los datos propios de la categoría van en la dirección como `a.<campo>`, igual que en la API.
  const query = searchParams.toString();
  const attributes = useMemo(
    () =>
      Object.fromEntries(
        Array.from(new URLSearchParams(query))
          .filter(([key, value]) => key.startsWith("a.") && value)
          .map(([key, value]) => [key.slice(2), value]),
      ),
    [query],
  );

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const params: Record<string, any> = { page, limit: 20 };
      if (categoryId) params.categoryId = categoryId;
      if (type) params.type = type;
      if (condition) params.condition = condition;
      if (neighborhood) params.neighborhood = neighborhood;
      if (search) params.query = search;
      if (minPrice) params.minPrice = Number(minPrice);
      if (maxPrice) params.maxPrice = Number(maxPrice);
      for (const [key, value] of Object.entries(attributes))
        params[`a.${key}`] = value;

      const res = await listingsApi.getAll(params);
      setListings(res.data || []);
      setTotalPages(res.meta?.totalPages || 1);
    } catch {
      setListings([]);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [
    page,
    categoryId,
    type,
    condition,
    neighborhood,
    search,
    minPrice,
    maxPrice,
    attributes,
  ]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  useEffect(() => {
    let active = true;
    categoriesApi
      .getAll({ lang: i18n.language })
      .then((res) => {
        if (active) setCategories(res || []);
      })
      .catch((e) => {
        if (active) notifyError("load", e);
      });
    return () => {
      active = false;
    };
  }, [i18n.language]);

  const {
    own,
    isLoaded: fieldsLoaded,
    isError: fieldsFailed,
    refetch: reloadFields,
  } = useListingFields(categoryId);
  const category = categories.find((c) => c.id === categoryId);
  const rootId = category?.parentId ?? category?.id;
  const subcategories = rootId ? childCategories(categories, rootId) : [];

  const setAttributes = (next: Record<string, string>) => {
    const params = new URLSearchParams(query);
    for (const key of Object.keys(attributes)) params.delete(`a.${key}`);
    for (const [key, value] of Object.entries(next))
      params.set(`a.${key}`, value);
    params.delete("page");
    router.push(`/listings?${params.toString()}`, { scroll: false });
  };

  // Los filtros propios de una categoría no valen para otra.
  const changeCategory = (id: string) => {
    const params = new URLSearchParams(query);
    for (const key of Object.keys(attributes)) params.delete(`a.${key}`);
    for (const key of ["type", "condition", "page"]) params.delete(key);
    if (id) params.set("category", id);
    else params.delete("category");
    router.push(`/listings?${params.toString()}`, { scroll: false });
  };

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/listings?${params.toString()}`, { scroll: false });
  };

  const clearFilters = () => {
    router.push("/listings", { scroll: false });
  };

  const hasActiveFilters =
    categoryId ||
    type ||
    condition ||
    neighborhood ||
    minPrice ||
    maxPrice ||
    Object.keys(attributes).length > 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-heading">{t("common.listings.title")}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("web.listings.subtitle")}
          </p>
        </div>
        <button
          aria-expanded={showFilters}
          aria-controls="listing-filters"
          onClick={() => setShowFilters(!showFilters)}
          className="btn-secondary flex items-center gap-2 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {t("web.listings.filters")}
        </button>
      </div>

      <nav
        aria-label={t("web.listings.quickCategories")}
        className="listing-category-strip mt-5"
      >
        <button
          type="button"
          aria-pressed={!categoryId}
          onClick={() => changeCategory("")}
          className={!categoryId ? "is-active" : ""}
        >
          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          {t("web.listings.all")}
        </button>
        {rootCategories(categories).map((cat) => {
          const Icon = getCategoryLineIcon(cat.icon, cat.slug);
          return (
            <button
              type="button"
              key={cat.id}
              aria-pressed={rootId === cat.id}
              className={rootId === cat.id ? "is-active" : ""}
              onClick={() => changeCategory(cat.id)}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {cat.name}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 flex flex-col gap-8 lg:flex-row">
        {/* Sidebar Filters */}
        <aside
          id="listing-filters"
          className={`${showFilters ? "block" : "hidden"} w-full lg:block lg:w-64 lg:flex-shrink-0`}
        >
          <div className="space-y-6 surface-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">
                {t("web.listings.filters")}
              </h3>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="text-xs text-primary-600 hover:text-primary-700"
                >
                  {t("web.listings.clearAll")}
                </button>
              )}
            </div>

            {/* Search */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                {t("web.listings.search")}
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  key={`search-${search}`}
                  defaultValue={search}
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      updateFilter("q", (e.target as HTMLInputElement).value);
                  }}
                  className="input-field pl-10"
                  placeholder={t("web.listings.searchPlaceholder")}
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                {t("common.listings.categoryLabel")}
              </label>
              <select
                value={categoryId}
                onChange={(e) => changeCategory(e.target.value)}
                className="input-field"
                aria-label={t("web.listings.filterByCategory")}
                title={t("web.listings.filterByCategory")}
              >
                <option value="">{t("web.listings.all")}</option>
                {groupedCategories(categories).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.parentId ? `\u00a0\u00a0\u00a0${cat.name}` : cat.name}
                  </option>
                ))}
              </select>
            </div>

            <NeighborhoodSelect
              variant="filter"
              value={neighborhood}
              onChange={(v) => updateFilter("neighborhood", v)}
            />

            {/* Datos propios de la categoría */}
            {subcategories.length > 0 && rootId && (
              <div>
                <p className="mb-1 text-sm font-medium text-gray-700">
                  {t("common.fields.subcategory")}
                </p>
                <Chips
                  label={t("common.fields.subcategory")}
                  options={[
                    { value: rootId, label: t("web.listings.all") },
                    ...subcategories.map((c) => ({
                      value: c.id,
                      label: c.name,
                    })),
                  ]}
                  selected={[categoryId]}
                  onPress={(id) => {
                    if (id !== categoryId) changeCategory(id);
                  }}
                />
              </div>
            )}
            {fieldsFailed && !fieldsLoaded && (
              <button
                type="button"
                onClick={() => {
                  void reloadFields();
                }}
                className="text-left text-sm font-medium text-primary-600"
              >
                {t("common.fields.loadFailed")} {t("mobile.common.retry")}
              </button>
            )}
            <AttributeFields
              filtering
              fields={own.fields}
              values={attributes}
              onChange={setAttributes}
            />

            {/* Type */}
            {!own.type && (
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t("web.listings.type")}
                </label>
                <select
                  value={type}
                  onChange={(e) => updateFilter("type", e.target.value)}
                  className="input-field"
                  aria-label={t("web.listings.filterByType")}
                  title={t("web.listings.filterByType")}
                >
                  <option value="">{t("web.listings.allMasc")}</option>
                  {LISTING_TYPES.map((lt) => (
                    <option key={lt.value} value={lt.value}>
                      {t(`web.enums.listingType.${lt.value}`)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Condition */}
            {own.condition && (
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  {t("web.listings.condition")}
                </label>
                <select
                  value={condition}
                  onChange={(e) => updateFilter("condition", e.target.value)}
                  className="input-field"
                  aria-label={t("web.listings.filterByCondition")}
                  title={t("web.listings.filterByCondition")}
                >
                  <option value="">{t("web.listings.all")}</option>
                  {CONDITIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {t(`web.enums.condition.${c.value}`)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Price Range */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                {t("web.listings.price")}
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  key={`minPrice-${minPrice}`}
                  defaultValue={minPrice}
                  onBlur={(e) => updateFilter("minPrice", e.target.value)}
                  className="input-field"
                  placeholder={t("web.listings.min")}
                />
                <input
                  type="number"
                  key={`maxPrice-${maxPrice}`}
                  defaultValue={maxPrice}
                  onBlur={(e) => updateFilter("maxPrice", e.target.value)}
                  className="input-field"
                  placeholder={t("web.listings.max")}
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Listings Grid */}
        <div className="min-w-0 flex-1">
          {/* Active filter chips */}
          {hasActiveFilters && (
            <div className="mb-4 flex flex-wrap gap-2">
              {categoryId && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                  {category?.name ?? t("web.listings.categoryChip")}
                  <button
                    onClick={() => changeCategory("")}
                    aria-label={t("web.listings.removeCategory")}
                    title={t("web.listings.removeCategory")}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {own.fields
                .filter((f) => attributes[f.key])
                .map((f) => (
                  <span
                    key={f.key}
                    className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700"
                  >
                    {filterLabel(f, attributes[f.key], t)}
                    <button
                      onClick={() =>
                        setAttributes(
                          withField<string>(
                            own.fields,
                            attributes,
                            f.key,
                            undefined,
                            true,
                          ),
                        )
                      }
                      aria-label={`${t("common.actions.clear")}: ${filterLabel(f, attributes[f.key], t)}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              {type && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                  {LISTING_TYPES.some((lt) => lt.value === type)
                    ? t(`web.enums.listingType.${type}`)
                    : type}
                  <button
                    onClick={() => updateFilter("type", "")}
                    aria-label={t("web.listings.removeType")}
                    title={t("web.listings.removeType")}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {neighborhood && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                  {neighborhood}
                  <button
                    onClick={() => updateFilter("neighborhood", "")}
                    aria-label={t("web.listings.removeNeighborhood")}
                    title={t("web.listings.removeNeighborhood")}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {condition && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                  {CONDITIONS.some((c) => c.value === condition)
                    ? t(`web.enums.condition.${condition}`)
                    : condition}
                  <button
                    onClick={() => updateFilter("condition", "")}
                    aria-label={t("web.listings.removeCondition")}
                    title={t("web.listings.removeCondition")}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          <AdBanner placement="LISTINGS" className="mb-6" />

          {loading ? (
            <div className="flex justify-center py-20">
              <LoadingSpinner size="lg" />
            </div>
          ) : loadFailed ? (
            <ErrorMessage onRetry={fetchListings} />
          ) : listings.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {listings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-8">
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    onPageChange={(p) => {
                      const params = new URLSearchParams(
                        searchParams.toString(),
                      );
                      params.set("page", String(p));
                      router.push(`/listings?${params.toString()}`);
                    }}
                  />
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title={t("web.listings.emptyTitle")}
              description={t("web.listings.emptyDescription")}
              actionLabel={t("web.listings.clearFilters")}
              onAction={clearFilters}
            />
          )}
        </div>
      </div>
    </div>
  );
}
