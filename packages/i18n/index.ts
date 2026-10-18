import esCommon from './locales/es/common.json';
import esAuth from './locales/es/auth.json';
import esNavigation from './locales/es/navigation.json';
import esOrders from './locales/es/orders.json';
import esUsers from './locales/es/users.json';
import esMobile from './locales/es/mobile.json';
import esWeb from './locales/es/web.json';
import ptCommon from './locales/pt/common.json';
import ptAuth from './locales/pt/auth.json';
import ptNavigation from './locales/pt/navigation.json';
import ptOrders from './locales/pt/orders.json';
import ptUsers from './locales/pt/users.json';
import ptMobile from './locales/pt/mobile.json';
import ptWeb from './locales/pt/web.json';

export const namespaces = ['common', 'auth', 'navigation', 'orders', 'users', 'mobile', 'web'] as const;
export const supportedLanguages = ['pt', 'es'] as const;
export const defaultLanguage = 'pt';

export const resources = {
  es: {
    common: esCommon,
    auth: esAuth,
    navigation: esNavigation,
    orders: esOrders,
    users: esUsers,
    mobile: esMobile,
    web: esWeb,
  },
  pt: {
    common: ptCommon,
    auth: ptAuth,
    navigation: ptNavigation,
    orders: ptOrders,
    users: ptUsers,
    mobile: ptMobile,
    web: ptWeb,
  },
} as const;

export type SupportedLanguage = typeof supportedLanguages[number];
export type I18nNamespace = typeof namespaces[number];
