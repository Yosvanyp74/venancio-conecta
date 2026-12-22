import { Alert, Linking } from 'react-native';
import i18n from '@/utils/i18n';

const open = (url: string, fallback: string) =>
  Linking.openURL(url).catch(() => Alert.alert(i18n.t('mobile.common.error'), fallback));

/** Abre el marcador; si el aparato no puede llamar, muestra el número. */
export const callPhone = (phone: string) => open(`tel:${phone.replace(/[^\d+]/g, '')}`, phone);

export const openMap = (address: string) =>
  open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, address);
