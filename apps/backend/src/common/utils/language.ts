export type SupportedLanguage = 'pt' | 'es';

const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['pt', 'es'];
const DEFAULT_LANGUAGE: SupportedLanguage = 'pt';

const normalizeToken = (value?: string): string => (value || '').toLowerCase();

export const resolveLanguage = (
  langParam?: string,
  acceptLanguage?: string,
): SupportedLanguage => {
  const direct = normalizeToken(langParam);
  if (direct.startsWith('pt')) return 'pt';
  if (direct.startsWith('es')) return 'es';

  const header = normalizeToken(acceptLanguage);
  if (!header) return DEFAULT_LANGUAGE;

  const first = header.split(',')[0]?.trim() || '';
  if (first.startsWith('pt')) return 'pt';
  if (first.startsWith('es')) return 'es';

  const matched = SUPPORTED_LANGUAGES.find((lang) => header.includes(lang));
  return matched || DEFAULT_LANGUAGE;
};

export const localizeCategoryName = (
  category:
    | { nameEs?: string | null; namePt?: string | null; name?: string | null }
    | null
    | undefined,
  lang: SupportedLanguage,
): string | undefined => {
  if (!category) return undefined;
  const primary = lang === 'pt' ? category.namePt : category.nameEs;
  const fallback = lang === 'pt' ? category.nameEs : category.namePt;
  return primary || fallback || category.name || undefined;
};

export const localizeCategory = <
  T extends {
    nameEs?: string | null;
    namePt?: string | null;
    parent?: any;
    children?: any[];
  },
>(
  category: T | null | undefined,
  lang: SupportedLanguage,
): T | null | undefined => {
  if (!category) return category;
  const name = localizeCategoryName(category, lang);
  const localized = { ...category, name } as T;

  if (category.parent) {
    localized.parent = localizeCategory(category.parent, lang) as T['parent'];
  }

  if (Array.isArray(category.children)) {
    localized.children = category.children.map((child) =>
      localizeCategory(child as T, lang),
    );
  }

  return localized;
};

export const localizeCategoryList = <
  T extends { nameEs?: string | null; namePt?: string | null },
>(
  categories: T[],
  lang: SupportedLanguage,
): T[] => categories.map((category) => localizeCategory(category, lang) as T);
