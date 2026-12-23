import esCommon from './locales/es/common.json';
import esAuth from './locales/es/auth.json';
import esNavigation from './locales/es/navigation.json';
import esOrders from './locales/es/orders.json';
import esUsers from './locales/es/users.json';
import esMobile from './locales/es/mobile.json';
import esWeb from './locales/es/web.json';
import esMarketplace from './locales/es/marketplace.json';
import esLegal from './locales/es/legal.json';
import ptCommon from './locales/pt/common.json';
import ptAuth from './locales/pt/auth.json';
import ptNavigation from './locales/pt/navigation.json';
import ptOrders from './locales/pt/orders.json';
import ptUsers from './locales/pt/users.json';
import ptMobile from './locales/pt/mobile.json';
import ptWeb from './locales/pt/web.json';
import ptMarketplace from './locales/pt/marketplace.json';
import ptLegal from './locales/pt/legal.json';

export const namespaces = ['common', 'auth', 'navigation', 'orders', 'users', 'mobile', 'web', 'marketplace', 'legal'] as const;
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
    marketplace: esMarketplace,
    legal: esLegal,
  },
  pt: {
    common: ptCommon,
    auth: ptAuth,
    navigation: ptNavigation,
    orders: ptOrders,
    users: ptUsers,
    mobile: ptMobile,
    web: ptWeb,
    marketplace: ptMarketplace,
    legal: ptLegal,
  },
} as const;

export type SupportedLanguage = typeof supportedLanguages[number];
export type I18nNamespace = typeof namespaces[number];
