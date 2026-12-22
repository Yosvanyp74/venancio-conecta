import React, { useState } from 'react';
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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { eventsApi } from '@/api/events';
import { formatDateTime, formatPrice } from '@/utils/format';
import { useTranslation } from 'react-i18next';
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
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  const { data: event, isLoading, isError, refetch } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id),
  });

  const rsvpMutation = useMutation({
    mutationFn: () => eventsApi.rsvp(id, 'GOING'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event', id] });
    },
    onError: () => {
      Alert.alert(t('mobile.common.error'), t('mobile.eventDetail.rsvpFailed'));
    },
  });

  const cancelRsvpMutation = useMutation({
    mutationFn: () => eventsApi.cancelRsvp(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event', id] });
    },
    onError: () => {
      Alert.alert(t('mobile.common.error'), t('mobile.eventDetail.cancelFailed'));
    },
  });

  const isGoing = event?.userRsvp?.status === 'GOING';

  const handleRsvp = () => {
    if (isGoing) {
      cancelRsvpMutation.mutate();
    } else {
      rsvpMutation.mutate();
    }
  };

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
                {formatDateTime(event.startDate)} — {formatDateTime(event.endDate)}
              </Text>
            </View>
          </View>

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

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom RSVP Button */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.rsvpButton, isGoing && styles.rsvpButtonCancel]}
          onPress={handleRsvp}
          disabled={rsvpMutation.isPending || cancelRsvpMutation.isPending}
        >
          {(rsvpMutation.isPending || cancelRsvpMutation.isPending) ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <>
              <Ionicons
                name={isGoing ? 'close-circle-outline' : 'checkmark-circle-outline'}
                size={20}
                color={colors.white}
              />
              <Text style={styles.rsvpButtonText}>
                {isGoing ? t('mobile.eventDetail.cancelRsvp') : t('mobile.eventDetail.rsvp')}
              </Text>
            </>
          )}
        </TouchableOpacity>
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
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.background,
    ...shadows.lg,
  },
  rsvpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  rsvpButtonCancel: {
    backgroundColor: colors.error,
  },
  rsvpButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.white,
  },
});

export default EventDetailScreen;
