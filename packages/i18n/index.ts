import esCommon from './locales/es/common.json';
import esAuth from './locales/es/auth.json';
import esNavigation from './locales/es/navigation.json';
import esOrders from './locales/es/orders.json';
import esUsers from './locales/es/users.json';
import ptCommon from './locales/pt/common.json';
import ptAuth from './locales/pt/auth.json';
import ptNavigation from './locales/pt/navigation.json';
import ptOrders from './locales/pt/orders.json';
import ptUsers from './locales/pt/users.json';

export const namespaces = ['common', 'auth', 'navigation', 'orders', 'users'] as const;
export const supportedLanguages = ['pt', 'es'] as const;
export const defaultLanguage = 'pt';

export const resources = {
  es: {
    common: esCommon,
    auth: esAuth,
    navigation: esNavigation,
    orders: esOrders,
    users: esUsers,
  },
  pt: {
    common: ptCommon,
    auth: ptAuth,
    navigation: ptNavigation,
    orders: ptOrders,
    users: ptUsers,
  },
} as const;

export type SupportedLanguage = typeof supportedLanguages[number];
export type I18nNamespace = typeof namespaces[number];
