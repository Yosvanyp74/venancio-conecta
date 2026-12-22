import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Linking,
  Alert,
  AppState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { eventsApi } from '@/api/events';
import { apiErrorMessage } from '@/api/marketplace';
import { addEventToCalendar, eventEnd, getCalendarState, removeEventFromCalendar } from '@/utils/eventCalendar';
import { formatDateTime, formatPrice } from '@/utils/format';
import { useTranslation } from 'react-i18next';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useAuthStore } from '@/store/authStore';
import ErrorState from '@/components/common/ErrorState';
import type { HomeStackParamList } from '@/types';

type Props = StackScreenProps<HomeStackParamList, 'EventDetail'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COVER_HEIGHT = 240;

const EventDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { id } = route.params;
  const queryClient = useQueryClient();
  const requireAuth = useRequireAuth();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  const { data: event, isLoading, isError, refetch } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id),
  });

  const rsvpQuery = useQuery({
    queryKey: ['event', id, 'rsvp'],
    queryFn: () => eventsApi.getMyRsvp(id),
    enabled: isAuthenticated,
  });
  const isGoing = rsvpQuery.data?.status === 'GOING';

  const calendarKey = ['event', id, 'calendar'];
  const { data: calendarState } = useQuery({
    // Con la versión del evento: si el organizador lo cambia, se revisa el calendario otra vez.
    queryKey: [...calendarKey, event?.updatedAt],
    queryFn: () => getCalendarState(event!),
    enabled: !!event,
  });
  const inCalendar = calendarState === 'saved' || calendarState === 'unverified';

  // Al volver a la app: pudo haberse borrado o añadido desde el calendario.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') queryClient.invalidateQueries({ queryKey: ['event', id, 'calendar'] });
    });
    return () => sub.remove();
  }, [id, queryClient]);

  const addMutation = useMutation({
    mutationFn: () => addEventToCalendar(event!),
    onSettled: () => queryClient.invalidateQueries({ queryKey: calendarKey }),
  });

  const removeMutation = useMutation({
    mutationFn: (_: { cancelled: boolean }) => removeEventFromCalendar(event!),
    onSuccess: (previous, { cancelled }) => {
      if (previous === 'unverified') {
        Alert.alert(t('mobile.eventDetail.calendarManualTitle'), t('mobile.eventDetail.calendarManual'));
      } else if (previous === 'saved' && cancelled) {
        Alert.alert(t('mobile.eventDetail.rsvpCancelled'), t('mobile.eventDetail.calendarRemoved'));
      }
    },
    onError: () => Alert.alert(t('mobile.common.error'), t('mobile.eventDetail.calendarRemoveFailed')),
    onSettled: () => queryClient.invalidateQueries({ queryKey: calendarKey }),
  });

  const handleCalendar = () => {
    if (!inCalendar) {
      addMutation.mutate();
      return;
    }
    Alert.alert(t('mobile.eventDetail.inCalendar'), t('mobile.eventDetail.calendarRemoveAsk'), [
      { text: t('mobile.eventDetail.keep'), style: 'cancel' },
      {
        text: t('mobile.eventDetail.remove'),
        style: 'destructive',
        onPress: () => removeMutation.mutate({ cancelled: false }),
      },
    ]);
  };

  const rsvpMutation = useMutation({
    mutationFn: async (going: boolean) => {
      if (going) await eventsApi.rsvp(id, 'GOING');
      else await eventsApi.cancelRsvp(id);
    },
    onSuccess: (_, going) => {
      queryClient.setQueryData(['event', id, 'rsvp'], { status: going ? 'GOING' : null });
      if (!going) {
        removeMutation.mutate({ cancelled: true });
      } else if (!inCalendar) {
        Alert.alert(t('mobile.eventDetail.rsvpDone'), t('mobile.eventDetail.calendarAsk'), [
          { text: t('mobile.eventDetail.notNow'), style: 'cancel' },
          { text: t('mobile.eventDetail.addToCalendar'), onPress: () => addMutation.mutate() },
        ]);
      }
    },
    onError: (e, going) => {
      Alert.alert(
        t('mobile.common.error'),
        apiErrorMessage(e) ?? t(going ? 'mobile.eventDetail.rsvpFailed' : 'mobile.eventDetail.cancelFailed'),
      );
    },
    // Aunque falle: pudo haberse respondido desde otro dispositivo.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['event', id] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError || !event) {
    return (
      <View style={styles.loaderContainer}>
        <ErrorState onRetry={refetch} />
      </View>
    );
  }

  const isCancelled = event.status === 'CANCELLED';
  const hasEnded = eventEnd(event) < new Date();
  // Sin hora de fin la API devuelve fin = inicio: no se repite.
  const showEnd = new Date(event.endDate) > new Date(event.startDate);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Cover Image */}
        <View style={styles.coverContainer}>
          {event.coverImage ? (
            <Image source={{ uri: event.coverImage }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <View style={[styles.coverImage, styles.coverPlaceholder]}>
              <Ionicons name="calendar-outline" size={64} color={colors.textMuted} />
            </View>
          )}

          <TouchableOpacity
            style={[styles.overlayBackButton, { top: insets.top + spacing.sm }]}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Title */}
          <Text style={styles.title}>{event.title}</Text>

          {/* Date & Time */}
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={20} color={colors.primary} />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>{t('mobile.eventDetail.dateTime')}</Text>
              <Text style={styles.infoValue}>
                {formatDateTime(event.startDate)}
                {showEnd ? ` — ${formatDateTime(event.endDate)}` : ''}
              </Text>
            </View>
          </View>

          {!hasEnded && (!isCancelled || inCalendar) && (
            <TouchableOpacity
              style={[styles.calendarButton, inCalendar && styles.calendarButtonSaved]}
              onPress={handleCalendar}
              disabled={addMutation.isPending || removeMutation.isPending}
              accessibilityRole="button"
            >
              <Ionicons
                name={inCalendar ? 'checkmark-circle' : 'notifications-outline'}
                size={18}
                color={colors.primary}
              />
              <Text style={styles.calendarButtonText}>
                {t(inCalendar ? 'mobile.eventDetail.inCalendar' : 'mobile.eventDetail.addToCalendar')}
              </Text>
            </TouchableOpacity>
          )}

          {/* Location */}
          <TouchableOpacity
            style={styles.infoRow}
            onPress={() => {
              if (event.latitude && event.longitude) {
                Linking.openURL(`https://maps.google.com/?q=${event.latitude},${event.longitude}`);
              }
            }}
          >
            <Ionicons
              name={event.isOnline ? 'videocam-outline' : 'location-outline'}
              size={20}
              color={colors.primary}
            />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>
                {event.isOnline ? t('mobile.eventDetail.onlineEvent') : t('mobile.eventDetail.location')}
              </Text>
              <Text style={styles.infoValue}>
                {event.isOnline ? t('mobile.eventDetail.virtual') : event.location}
                {event.address ? ` · ${event.address}` : ''}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Organizer */}
          {event.business && (
            <TouchableOpacity
              style={styles.organizerRow}
              onPress={() => navigation.navigate('BusinessDetail', { id: event.business!.id })}
            >
              {event.business.logo ? (
                <Image source={{ uri: event.business.logo }} style={styles.organizerLogo} />
              ) : (
                <View style={[styles.organizerLogo, styles.organizerLogoPlaceholder]}>
                  <Ionicons name="business-outline" size={16} color={colors.textMuted} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.organizerLabel}>{t('mobile.eventDetail.organizedBy')}</Text>
                <Text style={styles.organizerName}>{event.business.name}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('mobile.eventDetail.description')}</Text>
            <Text
              style={styles.descriptionText}
              numberOfLines={descriptionExpanded ? undefined : 5}
            >
              {event.description}
            </Text>
            {event.description.length > 200 && (
              <TouchableOpacity onPress={() => setDescriptionExpanded(!descriptionExpanded)}>
                <Text style={styles.readMore}>
                  {descriptionExpanded ? t('mobile.eventDetail.seeLess') : t('mobile.eventDetail.seeMore')}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('mobile.eventDetail.details')}</Text>

            <View style={styles.detailsGrid}>
              {/* Type Badge */}
              <View style={styles.detailBadge}>
                <Ionicons name="pricetag-outline" size={16} color={colors.primary} />
                <Text style={styles.detailBadgeText}>
                  {t(`mobile.enums.eventType.${event.type}`, { defaultValue: event.type })}
                </Text>
              </View>

              {/* Online/In-person */}
              <View style={styles.detailBadge}>
                <Ionicons
                  name={event.isOnline ? 'videocam-outline' : 'people-outline'}
                  size={16}
                  color={colors.primary}
                />
                <Text style={styles.detailBadgeText}>
                  {event.isOnline ? t('mobile.eventDetail.online') : t('mobile.eventDetail.inPerson')}
                </Text>
              </View>

              {/* Price */}
              <View style={styles.detailBadge}>
                <Ionicons name="ticket-outline" size={16} color={colors.primary} />
                <Text style={styles.detailBadgeText}>
                  {event.isFree ? t('mobile.eventDetail.free') : formatPrice(event.price ?? 0)}
                </Text>
              </View>
            </View>

            {/* Attendees */}
            <View style={styles.attendeesRow}>
              <Ionicons name="people-outline" size={20} color={colors.textSecondary} />
              <Text style={styles.attendeesText}>
                {event.currentAttendees}
                {event.maxAttendees ? ` / ${event.maxAttendees}` : ''} {t('mobile.eventDetail.attendees')}
              </Text>
            </View>
          </View>

          {/* Online Link */}
          {event.isOnline && event.onlineLink && (
            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => Linking.openURL(event.onlineLink!)}
            >
              <Ionicons name="link-outline" size={20} color={colors.primary} />
              <Text style={styles.linkText}>{t('mobile.eventDetail.eventLink')}</Text>
              <Ionicons name="open-outline" size={16} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

      </ScrollView>

      {/* Bottom RSVP Button */}
      <View style={styles.bottomBar}>
        {isCancelled ? (
          <Text style={[styles.endedText, { color: colors.error }]}>{t('mobile.eventDetail.cancelled')}</Text>
        ) : hasEnded ? (
          <Text style={styles.endedText}>{t('mobile.eventDetail.ended')}</Text>
        ) : rsvpQuery.isError ? (
          <TouchableOpacity style={styles.rsvpButton} onPress={() => { void rsvpQuery.refetch(); }}>
            <Text style={styles.rsvpButtonText}>{t('mobile.common.retry')}</Text>
          </TouchableOpacity>
        ) : (
          // Misma altura en los dos estados: al confirmar no debe moverse nada.
          <TouchableOpacity
            style={[styles.rsvpButton, isGoing && styles.goingBar]}
            onPress={() => requireAuth(() => rsvpMutation.mutate(!isGoing))}
            disabled={rsvpMutation.isPending || rsvpQuery.isLoading}
            accessibilityRole="button"
            accessibilityLabel={t(isGoing ? 'mobile.eventDetail.cancelRsvp' : 'mobile.eventDetail.rsvp')}
          >
            {rsvpMutation.isPending || rsvpQuery.isLoading ? (
              <ActivityIndicator size="small" color={isGoing ? colors.primary : colors.white} />
            ) : isGoing ? (
              <>
                <View style={styles.goingRow}>
                  <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  <Text style={styles.goingText}>{t('mobile.eventDetail.going')}</Text>
                </View>
                <Text style={styles.cancelText}>{t('mobile.eventDetail.cancelRsvp')}</Text>
              </>
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={colors.white} />
                <Text style={styles.rsvpButtonText}>{t('mobile.eventDetail.rsvp')}</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  coverContainer: {
    position: 'relative',
  },
  coverImage: {
    width: SCREEN_WIDTH,
    height: COVER_HEIGHT,
  },
  coverPlaceholder: {
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayBackButton: {
    position: 'absolute',
    left: spacing.md,
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
  },
  title: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  calendarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.primarySoft,
    backgroundColor: colors.primarySoft,
  },
  calendarButtonText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.primary,
  },
  calendarButtonSaved: {
    backgroundColor: colors.background,
    borderColor: colors.primary,
  },
  goingBar: {
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primarySoft,
  },
  goingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  goingText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.primary,
  },
  cancelText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.error,
  },
  endedText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  infoValue: {
    ...typography.body,
    color: colors.text,
    marginTop: 2,
  },
  organizerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginVertical: spacing.md,
    gap: spacing.md,
  },
  organizerLogo: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
  },
  organizerLogoPlaceholder: {
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  organizerLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  organizerName: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  descriptionText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  readMore: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  detailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.full,
  },
  detailBadgeText: {
    ...typography.bodySmall,
    color: colors.text,
  },
  attendeesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  attendeesText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
  },
  linkText: {
    ...typography.body,
    color: colors.primary,
    flex: 1,
  },
  // En el flujo normal, no flotando: así nunca tapa el final del contenido.
  bottomBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.background,
    ...shadows.lg,
  },
  rsvpButton: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  rsvpButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.white,
  },
});

export default EventDetailScreen;
