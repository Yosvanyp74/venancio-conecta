import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { Event } from '@/types';
import { formatDate, formatPrice } from '@/utils/format';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '@/utils/dateLocale';

interface EventCardProps {
  event: Event;
  onPress: () => void;
}

const EventCard: React.FC<EventCardProps> = ({ event, onPress }) => {
  const { t } = useTranslation();
  const locale = getDateLocale();
  const startDate = parseISO(event.startDate);
  const endDate = parseISO(event.endDate);
  const dayNumber = startDate.getDate();
  const monthAbbr = format(startDate, 'MMM', { locale }).replace('.', '');

  const timeRange = `${format(startDate, 'HH:mm', { locale })} - ${format(endDate, 'HH:mm', { locale })}`;
  const dateFormatted = format(startDate, "EEEE, d 'de' MMMM", { locale });

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.imageContainer}>
        {event.coverImage ? (
          <Image source={{ uri: event.coverImage }} style={styles.coverImage} resizeMode="cover" />
        ) : (
          <View style={[styles.coverImage, styles.placeholder]}>
            <Ionicons name="calendar-outline" size={48} color={colors.textMuted} />
          </View>
        )}

        <View style={styles.dateBadge}>
          <Text style={styles.dateBadgeDay}>{dayNumber}</Text>
          <Text style={styles.dateBadgeMonth}>{monthAbbr}</Text>
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {event.title}
        </Text>

        <View style={styles.row}>
          <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.locationText} numberOfLines={1}>
            {event.location}
          </Text>
        </View>

        <View style={styles.row}>
          <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.dateTimeText} numberOfLines={1}>
            {dateFormatted} · {timeRange}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.attendeesRow}>
            <Ionicons name="people-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.attendeesText}>
              {event.currentAttendees}
              {event.maxAttendees ? ` / ${event.maxAttendees}` : ''} {t('mobile.cards.attendees')}
            </Text>
          </View>

          {event.isFree ? (
            <View style={styles.freeBadge}>
              <Text style={styles.freeBadgeText}>{t('mobile.cards.free')}</Text>
            </View>
          ) : event.price ? (
            <Text style={styles.priceText}>{formatPrice(event.price)}</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
    height: 140,
  },
  coverImage: {
    width: '100%',
    height: 140,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
  },
  placeholder: {
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    minWidth: 44,
  },
  dateBadgeDay: {
    ...typography.h3,
    color: colors.primary,
    lineHeight: 22,
  },
  dateBadgeMonth: {
    ...typography.tiny,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  info: {
    padding: spacing.md,
  },
  title: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  locationText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  dateTimeText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  attendeesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  attendeesText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  freeBadge: {
    backgroundColor: colors.success,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  freeBadgeText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '600',
  },
  priceText: {
    ...typography.bodySmall,
    fontWeight: 'bold',
    color: colors.primary,
  },
});

export default EventCard;
