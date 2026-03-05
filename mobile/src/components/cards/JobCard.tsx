import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { Job, JobType } from '@/types';
import { formatPrice } from '@/utils/format';

interface JobCardProps {
  job: Job;
  onPress: () => void;
}

const JOB_TYPE_LABELS: Record<JobType, string> = {
  [JobType.FULL_TIME]: 'Tiempo completo',
  [JobType.PART_TIME]: 'Medio tiempo',
  [JobType.CONTRACT]: 'Contrato',
  [JobType.FREELANCE]: 'Freelance',
  [JobType.INTERNSHIP]: 'Pasantía',
};

const JobCard: React.FC<JobCardProps> = ({ job, onPress }) => {
  const salaryRange =
    job.showSalary && (job.salaryMin || job.salaryMax)
      ? job.salaryMin && job.salaryMax
        ? `${formatPrice(job.salaryMin, job.salaryCurrency)} - ${formatPrice(job.salaryMax, job.salaryCurrency)}`
        : job.salaryMin
          ? `Desde ${formatPrice(job.salaryMin, job.salaryCurrency)}`
          : `Hasta ${formatPrice(job.salaryMax!, job.salaryCurrency)}`
      : null;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      {job.business?.logo ? (
        <Image source={{ uri: job.business.logo }} style={styles.logo} resizeMode="cover" />
      ) : (
        <View style={[styles.logo, styles.logoPlaceholder]}>
          <Ionicons name="briefcase-outline" size={20} color={colors.textMuted} />
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {job.title}
        </Text>

        {job.business?.name && (
          <Text style={styles.businessName} numberOfLines={1}>
            {job.business.name}
          </Text>
        )}

        <View style={styles.tagsRow}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{JOB_TYPE_LABELS[job.type]}</Text>
          </View>
          {job.isRemote && (
            <View style={[styles.tag, styles.remoteTag]}>
              <Ionicons name="globe-outline" size={10} color={colors.success} />
              <Text style={[styles.tagText, styles.remoteTagText]}>Remoto</Text>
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
