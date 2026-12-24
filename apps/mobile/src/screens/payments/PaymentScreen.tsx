import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { WebView } from 'react-native-webview';
import { apiErrorMessage } from '@/api/marketplace';
import { paymentUrl } from '@/api/merchant';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { colors } from '@/theme';

// Está en la pila de Perfil y en la del negocio.
type Props = StackScreenProps<{ Payment: { id: string } }, 'Payment'>;

/** Lo que puede cambiar al pagar un plan, un destacado o un banner. */
const AFFECTED = [['merchant', 'plan'], ['merchant', 'ads'], ['merchant', 'jobs'], ['myListings'], ['listings'], ['jobs']];

const originOf = (url: string) => /^https?:\/\/[^/?#]+/.exec(url)?.[0];

/** Pago con Pix o tarjeta: nuestra página web `/pay`, abierta dentro de la app con una clave que solo sirve para este pago. */
export default function PaymentScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [failed, setFailed] = useState(false);
  const { data: url, error, refetch } = useQuery({
    queryKey: ['payment-link', route.params.id],
    queryFn: () => paymentUrl(route.params.id),
    // Cada vez que se abre, una clave nueva; con la pantalla abierta no se cambia, o la página se recargaría a medio pago.
    gcTime: 0,
    staleTime: Infinity,
  });

  useEffect(() => () => AFFECTED.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey })), [queryClient]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader title={t('marketplace.payments.title')} />
      {failed || (error && !url) ? (
        <ErrorState
          message={(error && apiErrorMessage(error)) || t('marketplace.payments.loadError')}
          onRetry={() => {
            setFailed(false);
            void refetch();
          }}
        />
      ) : !url ? (
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      ) : (
        <WebView
          source={{ uri: url }}
          style={styles.web}
          startInLoadingState
          renderLoading={() => (
            <View style={[StyleSheet.absoluteFill, styles.cover]}>
              <ActivityIndicator color={colors.primary} />
            </View>
          )}
          setSupportMultipleWindows={false}
          onError={() => setFailed(true)}
          onHttpError={({ nativeEvent }) => {
            // También avisa de imágenes o scripts sueltos: solo cuenta la página.
            if (nativeEvent.url.split(/[?#]/)[0] === url.split(/[?#]/)[0]) setFailed(true);
          }}
          onMessage={({ nativeEvent }) => {
            if (nativeEvent.data === 'close' && navigation.isFocused()) navigation.goBack();
          }}
          // La página es solo la nuestra; el formulario de Mercado Pago va en marcos dentro de ella. Lo demás se abre en el navegador.
          onShouldStartLoadWithRequest={(request) => {
            if (request.isTopFrame === false || request.url === 'about:blank' || originOf(request.url) === originOf(url)) return true;
            if (request.url.startsWith('https://')) void Linking.openURL(request.url).catch(() => undefined);
            return false;
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  loading: { marginTop: 48 },
  web: { flex: 1, backgroundColor: colors.white },
  cover: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
});
