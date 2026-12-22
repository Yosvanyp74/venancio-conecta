import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StackScreenProps } from '@react-navigation/stack';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { jobsApi } from '@/api/jobs';
import { apiErrorMessage } from '@/api/marketplace';
import ReportModal from '@/components/common/ReportModal';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useAuthStore } from '@/store/authStore';
import { formatDate, formatDayRange, formatPrice, fullName } from '@/utils/format';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import type { HomeStackParamList } from '@/types';

type Props = StackScreenProps<HomeStackParamList, 'JobDetail'>;

const JobDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { id } = route.params;
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const queryClient = useQueryClient();
  const myId = useAuthStore((s) => s.user?.id);
  const requireAuth = useRequireAuth();
  const [coverLetter, setCoverLetter] = useState('');

  const { data: job, isLoading, isError, refetch } = useQuery({
    queryKey: ['job', id],
    queryFn: () => jobsApi.getById(id),
  });

  const { data: myApplication } = useQuery({
    queryKey: ['job', id, 'my-application'],
    queryFn: () => jobsApi.getMyApplication(id),
    enabled: !!myId,
  });

  const applyMutation = useMutation({
    mutationFn: (data: { coverLetter?: string; resumeUrl?: string }) =>
      jobsApi.apply(id, data),
    onSuccess: () => {
      setShowApplyModal(false);
      setCoverLetter('');
      queryClient.invalidateQueries({ queryKey: ['job', id] });
      Alert.alert(t('mobile.common.success'), t(job?.type === 'DAILY' ? 'mobile.dayJobs.interestSent' : 'mobile.jobDetail.applySuccess'));
    },
    onError: (e) => {
      Alert.alert(t('mobile.common.error'), apiErrorMessage(e) ?? t('mobile.jobDetail.applyFailed'));
    },
  });

  const handleApply = () => {
    applyMutation.mutate({
      coverLetter: coverLetter.trim() || undefined,
    });
  };

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isError || !job) {
    return (
      <View style={styles.loaderContainer}>
        <ErrorState onRetry={refetch} />
      </View>
    );
  }

  const isDaily = job.type === 'DAILY';
  const author = job.user;
  const authorName = author ? fullName(author.firstName, author.lastName) : '';
  const isMine = !!author && author.id === myId;
  const isOpen = job.status === 'ACTIVE' && !(job.expiresAt && new Date(job.expiresAt) <= new Date());
  const applied = myApplication?.status;

  const openChat = () =>
    requireAuth(() =>
      (navigation as any).navigate('MessagesTab', {
        screen: 'Chat',
        initial: false,
        params: { userId: author!.id, userName: authorName, userAvatar: author!.avatar ?? undefined },
      }),
    );

  const salaryText = isDaily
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
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Business + Title */}
          <View style={styles.headerSection}>
            {job.business?.logo || author?.avatar ? (
              <Image source={{ uri: (job.business?.logo ?? author?.avatar)! }} style={styles.businessLogo} resizeMode="cover" />
            ) : (
              <View style={[styles.businessLogo, styles.businessLogoPlaceholder]}>
                <Ionicons name={isDaily ? 'person-outline' : 'business-outline'} size={28} color={colors.textMuted} />
              </View>
            )}
            <Text style={styles.jobTitle}>{job.title}</Text>
            {job.business && (
              <Text style={styles.businessName}>{job.business.name}</Text>
            )}
            {!!author && (
              <TouchableOpacity onPress={() => navigation.push('SellerProfile', { id: author.id })} accessibilityRole="link">
                <Text style={[styles.businessName, { color: colors.primary }]}>{authorName}</Text>
                {!!author.createdAt && (
                  <Text style={styles.memberSince}>{t('mobile.dayJobs.memberSince', { date: formatDate(author.createdAt) })}</Text>
                )}
              </TouchableOpacity>
            )}
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
              <Text style={styles.locationText}>
                {job.location}
                {job.business?.city ? ` · ${job.business.city}` : ''}
              </Text>
            </View>
          </View>

          {/* Tags */}
          <View style={styles.tagsRow}>
            <View style={styles.tagBadge}>
              <Text style={styles.tagBadgeText}>
                {t(`mobile.enums.jobType.${job.type}`, { defaultValue: job.type })}
              </Text>
            </View>

            {isDaily && !!job.startDate && (
              <View style={[styles.tagBadge, styles.salaryBadge]}>
                <Ionicons name="calendar-outline" size={14} color={colors.primary} />
                <Text style={[styles.tagBadgeText, styles.salaryBadgeText]}>{formatDayRange(job.startDate, job.endDate)}</Text>
              </View>
            )}
            {job.includesMeals && (
              <View style={[styles.tagBadge, styles.remoteBadge]}>
                <Ionicons name="restaurant-outline" size={14} color={colors.success} />
                <Text style={[styles.tagBadgeText, styles.remoteBadgeText]}>{t('mobile.dayJobs.meals')}</Text>
              </View>
            )}
            {job.includesTransport && (
              <View style={[styles.tagBadge, styles.remoteBadge]}>
                <Ionicons name="bus-outline" size={14} color={colors.success} />
                <Text style={[styles.tagBadgeText, styles.remoteBadgeText]}>{t('mobile.dayJobs.transport')}</Text>
              </View>
            )}

            {job.isRemote && (
              <View style={[styles.tagBadge, styles.remoteBadge]}>
                <Ionicons name="globe-outline" size={14} color={colors.success} />
                <Text style={[styles.tagBadgeText, styles.remoteBadgeText]}>{t('mobile.cards.remote')}</Text>
              </View>
            )}

            {salaryText && (
              <View style={[styles.tagBadge, styles.salaryBadge]}>
                <Ionicons name="cash-outline" size={14} color={colors.primary} />
                <Text style={[styles.tagBadgeText, styles.salaryBadgeText]}>{salaryText}</Text>
              </View>
            )}
          </View>

          {/* Salary Period */}
          {salaryText && !isDaily && job.salaryPeriod && (
            <Text style={styles.salaryPeriod}>/ {job.salaryPeriod.toLowerCase()}</Text>
          )}

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="eye-outline" size={18} color={colors.textMuted} />
              <Text style={styles.statText}>{t('mobile.jobDetail.views', { count: job.views })}</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="people-outline" size={18} color={colors.textMuted} />
              <Text style={styles.statText}>{t(isDaily ? 'mobile.dayJobs.interested' : 'mobile.jobDetail.applications', { count: job.applicationsCount ?? 0 })}</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="person-outline" size={18} color={colors.textMuted} />
              <Text style={styles.statText}>{t(isDaily ? 'mobile.dayJobs.people' : 'mobile.jobDetail.positions', { count: job.positions ?? 1 })}</Text>
            </View>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('mobile.jobDetail.description')}</Text>
            <Text style={styles.sectionText}>{job.description}</Text>
          </View>

          {/* Requirements */}
          {job.requirements.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('mobile.jobDetail.requirements')}</Text>
              {job.requirements.map((req, index) => (
                <View key={index} style={styles.listItem}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.listItemText}>{req}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Responsibilities */}
          {job.responsibilities.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('mobile.jobDetail.responsibilities')}</Text>
              {job.responsibilities.map((resp, index) => (
                <View key={index} style={styles.listItem}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.listItemText}>{resp}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Benefits */}
          {job.benefits.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('mobile.jobDetail.benefits')}</Text>
              {job.benefits.map((benefit, index) => (
                <View key={index} style={styles.listItem}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text style={styles.listItemText}>{benefit}</Text>
                </View>
              ))}
            </View>
          )}

          {isDaily && (
            <View style={styles.notice}>
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.textSecondary} />
              <Text style={styles.noticeText}>{t('mobile.dayJobs.safety')}</Text>
            </View>
          )}
          {!isMine && (
            <TouchableOpacity style={styles.reportButton} onPress={() => requireAuth(() => setShowReport(true))} accessibilityRole="button">
              <Ionicons name="flag-outline" size={16} color={colors.textMuted} />
              <Text style={styles.reportText}>{t('mobile.report.action')}</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Apply Button */}
      <View style={styles.bottomBar}>
        {isMine ? (
          <TouchableOpacity
            style={styles.applyButton}
            onPress={() =>
              (navigation as any).navigate('ProfileTab', {
                screen: 'DayJobApplicants',
                params: { id: job.id, title: job.title },
                initial: false,
              })
            }
          >
            <Ionicons name="people-outline" size={20} color={colors.white} />
            <Text style={styles.applyButtonText}>{t('mobile.dayJobs.seeInterested')}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.bottomRow}>
            <TouchableOpacity
              style={[styles.applyButton, { flex: 1 }, (!isOpen || !!applied) && styles.applyButtonDone]}
              disabled={!isOpen || !!applied}
              onPress={() => requireAuth(() => setShowApplyModal(true))}
            >
              <Ionicons
                name={applied ? 'checkmark-circle' : isDaily ? 'hand-right-outline' : 'send-outline'}
                size={20}
                color={!isOpen || applied ? colors.textSecondary : colors.white}
              />
              <Text style={[styles.applyButtonText, (!isOpen || !!applied) && { color: colors.textSecondary }]}>
                {applied
                  ? t(`mobile.jobDetail.applied.${applied}`, { defaultValue: t('mobile.jobDetail.applied.PENDING') })
                  : !isOpen
                    ? t('mobile.jobDetail.closed')
                    : t(isDaily ? 'mobile.dayJobs.interestedAction' : 'mobile.jobDetail.apply')}
              </Text>
            </TouchableOpacity>
            {!!author && (
              <TouchableOpacity style={styles.chatButton} onPress={openChat} accessibilityRole="button" accessibilityLabel={t('mobile.dayJobs.chat')}>
                <Ionicons name="chatbubble-outline" size={22} color={colors.primary} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <ReportModal visible={showReport} jobId={job.id} onClose={() => setShowReport(false)} />

      {/* Apply Modal */}
      <Modal
        visible={showApplyModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowApplyModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t(isDaily ? 'mobile.dayJobs.interestedAction' : 'mobile.jobDetail.applyTitle')}</Text>
              <TouchableOpacity onPress={() => setShowApplyModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>{job.title}</Text>
            {job.business && (
              <Text style={styles.modalBusinessName}>{job.business.name}</Text>
            )}

            <Text style={styles.inputLabel}>{t(isDaily ? 'mobile.dayJobs.message' : 'mobile.jobDetail.coverLetter')}</Text>
            <TextInput
              style={styles.textArea}
              placeholder={t(isDaily ? 'mobile.dayJobs.messagePlaceholder' : 'mobile.jobDetail.coverLetterPlaceholder')}
              placeholderTextColor={colors.textMuted}
              value={coverLetter}
              onChangeText={setCoverLetter}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />

            {isDaily && <Text style={styles.adults}>{t('mobile.dayJobs.adultsOnly')}</Text>}
            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleApply}
              disabled={applyMutation.isPending}
            >
              {applyMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.submitButtonText}>{t('mobile.jobDetail.submit')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.md,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  businessLogo: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
  },
  businessLogoPlaceholder: {
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobTitle: {
    ...typography.h2,
    color: colors.text,
    textAlign: 'center',
  },
  businessName: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  locationText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primaryLight + '30',
    borderRadius: borderRadius.full,
  },
  tagBadgeText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
  remoteBadge: {
    backgroundColor: colors.success + '20',
  },
  remoteBadgeText: {
    color: colors.success,
  },
  salaryBadge: {
    backgroundColor: colors.backgroundSecondary,
  },
  salaryBadgeText: {
    color: colors.text,
    fontWeight: 'normal',
  },
  salaryPeriod: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.md,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  sectionText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  bullet: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  listItemText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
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
  applyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  applyButtonDone: { backgroundColor: colors.muted },
  bottomRow: { flexDirection: 'row', gap: spacing.sm },
  chatButton: {
    width: 56,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberSince: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.backgroundSecondary,
    marginBottom: spacing.md,
  },
  noticeText: { ...typography.caption, color: colors.textSecondary, flex: 1 },
  reportButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'center', padding: spacing.sm },
  reportText: { ...typography.caption, color: colors.textMuted },
  adults: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.md },
  applyButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.white,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.text,
  },
  modalSubtitle: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  modalBusinessName: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  inputLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  textArea: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    ...typography.body,
    color: colors.text,
    minHeight: 120,
    marginBottom: spacing.lg,
  },
  submitButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
  },
  submitButtonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.white,
  },
});

export default JobDetailScreen;
