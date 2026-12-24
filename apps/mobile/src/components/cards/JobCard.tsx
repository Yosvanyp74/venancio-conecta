import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { useTranslation } from 'react-i18next';
import { Job } from '@/types';
import { formatDayRange, formatPrice, fullName } from '@/utils/format';

interface JobCardProps {
  job: Job;
  onPress: () => void;
}

const JobCard: React.FC<JobCardProps> = ({ job, onPress }) => {
  const { t } = useTranslation();
  const isDaily = job.type === 'DAILY';
  const author = job.business?.name ?? (job.user ? fullName(job.user.firstName, job.user.lastName) : null);
  const image = job.business?.logo ?? job.user?.avatar;
  const salaryRange = isDaily
    ? job.salaryMin
      ? t('mobile.dayJobs.perDay', { amount: formatPrice(job.salaryMin, job.salaryCurrency) })
      : t('mobile.dayJobs.payToAgree')
    : job.showSalary && (job.salaryMin || job.salaryMax)
      ? job.salaryMin && job.salaryMax
        ? `${formatPrice(job.salaryMin, job.salaryCurrency)} - ${formatPrice(job.salaryMax, job.salaryCurrency)}`
        : job.salaryMin
          ? t('mobile.jobDetail.from', { amount: formatPrice(job.salaryMin, job.salaryCurrency) })
          : t('mobile.jobDetail.upTo', { amount: formatPrice(job.salaryMax!, job.salaryCurrency) })
      : null;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      {image ? (
        <Image source={{ uri: image }} style={styles.logo} resizeMode="cover" />
      ) : (
        <View style={[styles.logo, styles.logoPlaceholder]}>
          <Ionicons name={isDaily ? 'people-outline' : 'briefcase-outline'} size={20} color={colors.textMuted} />
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {job.title}
        </Text>

        {!!author && (
          <Text style={styles.businessName} numberOfLines={1}>
            {author}
          </Text>
        )}

        <View style={styles.tagsRow}>
          {job.isFeatured && (
            <View style={[styles.tag, styles.featuredTag]}>
              <Ionicons name="star" size={10} color={colors.white} />
              <Text style={[styles.tagText, { color: colors.white }]}>{t('marketplace.ads.featured')}</Text>
            </View>
          )}
          <View style={styles.tag}>
            <Text style={styles.tagText}>{t(`mobile.enums.jobType.${job.type}`, { defaultValue: job.type })}</Text>
          </View>
          {isDaily && !!job.startDate && (
            <View style={styles.tag}>
              <Text style={styles.tagText}>{formatDayRange(job.startDate, job.endDate)}</Text>
            </View>
          )}
          {isDaily && (
            <View style={styles.tag}>
              <Text style={styles.tagText}>{t('mobile.dayJobs.people', { count: job.positions ?? 1 })}</Text>
            </View>
          )}
          {job.isRemote && (
            <View style={[styles.tag, styles.remoteTag]}>
              <Ionicons name="globe-outline" size={10} color={colors.success} />
              <Text style={[styles.tagText, styles.remoteTagText]}>{t('mobile.cards.remote')}</Text>
            </View>
          )}
        </View>

        {salaryRange && (
          <Text style={styles.salary}>{salaryRange}</Text>
        )}

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={12} color={colors.textSecondary} />
          <Text style={styles.locationText} numberOfLines={1}>
            {job.location}
            {job.business?.city ? ` · ${job.business.city}` : ''}
          </Text>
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
    padding: spacing.md,
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
  },
  logoPlaceholder: {
    backgroundColor: colors.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    marginLeft: spacing.md,
  },
  title: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
  },
  businessName: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  tag: {
    backgroundColor: colors.muted,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  tagText: {
    ...typography.tiny,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  featuredTag: {
    backgroundColor: colors.warning,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  remoteTag: {
    backgroundColor: '#ECFDF5',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  remoteTagText: {
    color: colors.success,
  },
  salary: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.primary,
    marginTop: spacing.sm,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: spacing.xs,
  },
  locationText: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
});

export default JobCard;
