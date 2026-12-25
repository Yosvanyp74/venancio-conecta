import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import type { StackNavigationProp } from '@react-navigation/stack';

import { merchantPlanApi } from '@/api/merchant';
import { useCurrentBusiness } from '@/hooks/useMerchant';
import { useAuthStore } from '@/store/authStore';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';
import { fullName, getInitials } from '@/utils/format';
import { useTranslation } from 'react-i18next';
import type { ProfileStackParamList } from '@/types';

type NavigationProp = StackNavigationProp<ProfileStackParamList, 'Profile'>;

interface MenuItem {
  icon: keyof typeof Ionicons.glyphMap;
  labelKey: string;
  screen: keyof ProfileStackParamList;
}

const menuItems: MenuItem[] = [
  { icon: 'receipt-outline', labelKey: 'marketplace.myOrders.title', screen: 'MyOrders' },
  { icon: 'list-outline', labelKey: 'mobile.profile.myListings', screen: 'MyListings' },
  { icon: 'people-outline', labelKey: 'mobile.dayJobs.mine', screen: 'MyDayJobs' },
  { icon: 'notifications-circle-outline', labelKey: 'mobile.alerts.title', screen: 'Alerts' },
  { icon: 'heart-outline', labelKey: 'mobile.profile.favorites', screen: 'Favorites' },
  { icon: 'add-circle-outline', labelKey: 'mobile.profile.createListing', screen: 'CreateListing' },
  { icon: 'storefront-outline', labelKey: 'mobile.profile.createBusiness', screen: 'CreateBusiness' },
  { icon: 'diamond-outline', labelKey: 'marketplace.merchant.plan.offerTitle', screen: 'Plans' },
  { icon: 'notifications-outline', labelKey: 'mobile.profile.notifications', screen: 'Notifications' },
  { icon: 'settings-outline', labelKey: 'mobile.profile.settings', screen: 'Settings' },
  { icon: 'create-outline', labelKey: 'mobile.profile.editProfile', screen: 'EditProfile' },
];

function ProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp>();
  const { user, logout } = useAuthStore();
  const { business, isSuccess: businessesLoaded } = useCurrentBusiness();
  // Los planes solo aparecen si se venden en la app: con negocio, el suyo; sin él, los que se ofrecen.
  const { data: plan } = useQuery({
    queryKey: ['merchant', 'plan', business?.id],
    queryFn: () => merchantPlanApi.get(business!.id),
    enabled: !!business,
  });
  const { data: offer } = useQuery({
    queryKey: ['plan-offer', user?.id],
    queryFn: merchantPlanApi.offer,
    enabled: !!user && businessesLoaded && !business,
  });
  const showPlans = business ? !!plan?.enabled && plan.mobile : !!offer?.enabled;
  const items = menuItems.filter((item) => item.screen !== 'Plans' || showPlans);
  const open = (screen: MenuItem['screen']) => {
    if (screen === 'Plans' && business) return (navigation as any).navigate('BusinessTab', { screen: 'MerchantPlan', initial: false });
    navigation.navigate(screen as any);
  };

  const handleLogout = () => {
    Alert.alert(
      t('mobile.profile.logout'),
      t('mobile.profile.logoutConfirm'),
      [
        { text: t('mobile.common.cancel'), style: 'cancel' },
        {
          text: t('mobile.profile.logout'),
          style: 'destructive',
          onPress: () => logout(),
        },
      ],
    );
  };

  const name = user ? fullName(user.firstName, user.lastName) : '';

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Cover & Avatar */}
      <View style={styles.coverContainer}>
        {user?.coverImage ? (
          <Image source={{ uri: user.coverImage }} style={styles.coverImage} />
        ) : (
          <View style={styles.coverPlaceholder} />
        )}
        <View style={styles.avatarContainer}>
          {user?.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.initialsCircle]}>
              <Text style={styles.initialsText}>{getInitials(user?.firstName ?? '', user?.lastName ?? '')}</Text>
            </View>
          )}
        </View>
      </View>

      {/* User Info */}
      <View style={styles.infoContainer}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        {user?.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}
      </View>

      {user?.emailVerification && user.emailVerification !== 'none' && (
        <TouchableOpacity style={styles.verifyCard} onPress={() => navigation.navigate('VerifyEmail')} accessibilityRole="button">
          <Ionicons name="mail-unread-outline" size={20} color={colors.secondaryDark} />
          <Text style={styles.verifyText}>{t('mobile.verifyEmail.title')}</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.secondaryDark} />
        </TouchableOpacity>
      )}

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{user?.totalListings ?? 0}</Text>
          <Text style={styles.statLabel}>{t('mobile.profile.statListings')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{user?.totalSales ?? 0}</Text>
          <Text style={styles.statLabel}>{t('mobile.profile.statSales')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{user?.averageRating?.toFixed(1) ?? '0.0'}</Text>
          <Text style={styles.statLabel}>{t('mobile.profile.statRating')}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{user?.totalReviews ?? 0}</Text>
          <Text style={styles.statLabel}>{t('mobile.profile.statReviews')}</Text>
        </View>
      </View>

      {/* Menu Items */}
      <View style={styles.menuContainer}>
        {items.map((item) => (
          <TouchableOpacity
            key={item.screen}
            style={styles.menuItem}
            onPress={() => open(item.screen)}
            activeOpacity={0.7}
          >
            <View style={styles.menuIconContainer}>
              <Ionicons name={item.icon} size={22} color={colors.primary} />
            </View>
            <Text style={styles.menuLabel}>{t(item.labelKey)}</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.7}>
        <Ionicons name="log-out-outline" size={22} color={colors.error} />
        <Text style={styles.logoutText}>{t('mobile.profile.logout')}</Text>
      </TouchableOpacity>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  coverContainer: {
    height: 180,
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.primary,
  },
  avatarContainer: {
    position: 'absolute',
    bottom: -40,
    alignSelf: 'center',
    borderRadius: 50,
    borderWidth: 4,
    borderColor: colors.white,
    ...shadows.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  initialsCircle: {
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    ...typography.h2,
    color: colors.white,
  },
  verifyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.warningLight,
  },
  verifyText: { ...typography.body, flex: 1, fontWeight: '600', color: colors.secondaryDark },
  infoContainer: {
    alignItems: 'center',
    marginTop: 50,
    paddingHorizontal: spacing.lg,
  },
  name: {
    ...typography.h2,
    color: colors.text,
  },
  email: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: 2,
  },
  bio: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h3,
    color: colors.text,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.borderLight,
  },
  menuContainer: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  menuIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${colors.primary}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  menuLabel: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    marginHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  logoutText: {
    ...typography.body,
    color: colors.error,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  bottomSpacer: {
    height: spacing.xl,
  },
});

export default ProfileScreen;
