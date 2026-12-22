import React, { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import ErrorState from '@/components/common/ErrorState';
import ScreenHeader from '@/components/marketplace/ScreenHeader';
import { Card, SectionTitle } from '@/components/merchant/ui';
import { useNow, useUtilities } from '@/hooks/useUtilities';
import { borderRadius, colors, spacing, typography } from '@/theme';
import { dutiesAfter, dutiesNow, EMERGENCY_NUMBERS, nextDepartures, type BusRoute, type PharmacyDuty } from '@/types';
import { callPhone, openMap } from '@/utils/contact';
import { formatDate, formatDateTime, formatDayTime } from '@/utils/format';

const NEXT_SHOWN = 4;
const UPCOMING_SHOWN = 5;

function PhoneRow({ name, detail, phone }: { name: string; detail?: string | null; phone: string }) {
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      style={styles.phoneRow}
      onPress={() => callPhone(phone)}
      accessibilityRole="button"
      accessibilityLabel={t('mobile.utilities.callTo', { name })}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{name}</Text>
        {!!detail && <Text style={styles.muted}>{detail}</Text>}
      </View>
      <Text style={styles.phone}>{phone}</Text>
      <Ionicons name="call-outline" size={20} color={colors.primary} />
    </TouchableOpacity>
  );
}

function DutyCard({ duty, cityName }: { duty: PharmacyDuty; cityName: string }) {
  const { t } = useTranslation();
  const { name, address, phone } = duty.pharmacy;
  return (
    <Card style={styles.dutyCard}>
      <Text style={styles.dutyName}>{name}</Text>
      {!!address && <Text style={styles.body}>{address}</Text>}
      <Text style={styles.muted}>{t('mobile.utilities.until', { date: formatDayTime(duty.endsAt) })}</Text>
      <View style={styles.actions}>
        {!!phone && (
          <TouchableOpacity style={[styles.button, styles.buttonMain]} onPress={() => callPhone(phone)} accessibilityRole="button">
            <Ionicons name="call" size={18} color={colors.white} />
            <Text style={[styles.buttonText, { color: colors.white }]}>{t('mobile.utilities.call')}</Text>
          </TouchableOpacity>
        )}
        {!!address && (
          <TouchableOpacity style={styles.button} onPress={() => openMap(`${name}, ${address}, ${cityName}`)} accessibilityRole="button">
            <Ionicons name="map-outline" size={18} color={colors.primary} />
            <Text style={styles.buttonText}>{t('mobile.utilities.map')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </Card>
  );
}

function RouteCard({ route, now, timezone }: { route: BusRoute; now: Date; timezone: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const next = nextDepartures(route, now, timezone);
  return (
    <Card>
      <TouchableOpacity onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={styles.row}>
          <Text style={[styles.name, { flex: 1 }]}>{route.origin} → {route.destination}</Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
        </View>
        {!!route.company && <Text style={styles.muted}>{route.company}</Text>}
        {next ? (
          <>
            <Text style={styles.nextLabel}>{t(next.when === 'today' ? 'mobile.utilities.nextToday' : 'mobile.utilities.nextTomorrow')}</Text>
            <View style={styles.times}>
              {next.times.slice(0, NEXT_SHOWN).map((time, i) => (
                <Text key={time} style={[styles.time, i === 0 && next.when === 'today' && styles.timeFirst]}>{time}</Text>
              ))}
            </View>
          </>
        ) : (
          <Text style={styles.nextLabel}>{t('mobile.utilities.noDepartures')}</Text>
        )}
      </TouchableOpacity>
      {open && (
        <View style={styles.timetable}>
          {(['weekdays', 'saturdays', 'sundays'] as const).map((day) => (
            <View key={day}>
              <Text style={styles.dayLabel}>{t(`mobile.utilities.days.${day}`)}</Text>
              <Text style={styles.body}>{route[day].length > 0 ? route[day].join(' · ') : t('mobile.utilities.noService')}</Text>
            </View>
          ))}
          {!!route.note && <Text style={styles.body}>{route.note}</Text>}
          {!!route.phone && <PhoneRow name={route.company || t('mobile.utilities.info')} phone={route.phone} />}
          <Text style={styles.muted}>{t('mobile.utilities.updated', { date: formatDate(route.updatedAt) })}</Text>
        </View>
      )}
    </Card>
  );
}

/** Utilidad pública: farmacia de guardia, ómnibus y teléfonos. Funciona sin internet con lo último descargado. */
export default function PublicUtilitiesScreen() {
  const { t } = useTranslation();
  const now = useNow();
  const { data, isLoading, isError, isRefetching, refetch } = useUtilities();
  const current = data ? dutiesNow(data.duties, now) : [];
  const upcoming = data ? dutiesAfter(data.duties, now).slice(0, UPCOMING_SHOWN) : [];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title={t('mobile.utilities.title')} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { void refetch(); }} tintColor={colors.primary} />}
      >
        {data?.offline && (
          <View style={styles.offline}>
            <Ionicons name="cloud-offline-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.muted, { flex: 1 }]}>{t('mobile.utilities.offline', { date: formatDateTime(data.savedAt) })}</Text>
          </View>
        )}

        {isLoading && <ActivityIndicator style={{ marginVertical: spacing.lg }} color={colors.primary} />}
        {isError && !data && <ErrorState compact onRetry={refetch} />}

        {data && (
          <>
            <SectionTitle>{t('mobile.utilities.pharmacyNow')}</SectionTitle>
            {current.length > 0 ? (
              current.map((duty) => <DutyCard key={duty.id} duty={duty} cityName={data.cityName} />)
            ) : (
              <Card><Text style={styles.body}>{t('mobile.utilities.noPharmacy')}</Text></Card>
            )}
            {upcoming.length > 0 && (
              <Card>
                <Text style={styles.dayLabel}>{t('mobile.utilities.upcoming')}</Text>
                {upcoming.map((duty) => (
                  <View key={duty.id} style={styles.upcomingRow}>
                    <Text style={[styles.body, { flex: 1 }]}>{duty.pharmacy.name}</Text>
                    <Text style={styles.muted}>{formatDayTime(duty.startsAt)}</Text>
                  </View>
                ))}
              </Card>
            )}
          </>
        )}

        {/* No dependen de la API: se ven siempre, también en la primera apertura sin internet. */}
        <SectionTitle>{t('mobile.utilities.emergencies')}</SectionTitle>
        <Card>
          {EMERGENCY_NUMBERS.map(({ key, phone }) => (
            <PhoneRow key={key} name={t(`mobile.utilities.emergency.${key}`)} phone={phone} />
          ))}
        </Card>

        {data && (
          <>
            <SectionTitle>{t('mobile.utilities.buses')}</SectionTitle>
            {data.busRoutes.length > 0 ? (
              <>
                {data.busRoutes.map((route) => (
                  <RouteCard key={route.id} route={route} now={now} timezone={data.timezone} />
                ))}
                <Text style={styles.muted}>{t('mobile.utilities.busNotice')}</Text>
              </>
            ) : (
              <Card><Text style={styles.body}>{t('mobile.utilities.noBuses')}</Text></Card>
            )}

            {data.phones.length > 0 && (
              <>
                <SectionTitle>{t('mobile.utilities.phones')}</SectionTitle>
                <Card>
                  {data.phones.map((p) => (
                    <PhoneRow key={p.id} name={p.name} detail={p.description} phone={p.phone} />
                  ))}
                </Card>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundSecondary },
  content: { padding: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { ...typography.body, fontWeight: '600', color: colors.text },
  body: { ...typography.bodySmall, color: colors.text },
  muted: { ...typography.caption, color: colors.textSecondary },
  offline: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: borderRadius.md, backgroundColor: colors.muted },
  dutyCard: { backgroundColor: colors.warningLight, borderWidth: 1, borderColor: colors.secondary, gap: 2 },
  dutyName: { ...typography.h3, color: colors.text },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  button: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, borderRadius: borderRadius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.primary },
  buttonMain: { backgroundColor: colors.primary },
  buttonText: { ...typography.bodySmall, fontWeight: '600', color: colors.primary },
  upcomingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44, paddingVertical: 6 },
  phone: { ...typography.body, fontWeight: '600', color: colors.primary },
  nextLabel: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.sm },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: 4 },
  time: { ...typography.body, fontWeight: '600', color: colors.text, backgroundColor: colors.muted, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: borderRadius.sm, overflow: 'hidden' },
  timeFirst: { backgroundColor: colors.primary, color: colors.white },
  timetable: { gap: spacing.sm, marginTop: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  dayLabel: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
});
