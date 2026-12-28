import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MilkYieldBarChart } from '@/components/charts/farm-charts';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DueBadge } from '@/components/ui/due-badge';
import { EntryModal } from '@/components/ui/entry-modal';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { QuickAction } from '@/components/ui/quick-action';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useUnreadAlertCount } from '@/features/alerts/use-alerts';
import { useAuth } from '@/features/auth/auth-context';
import { AnimalFormModal } from '@/features/farm/animal-form-modal';
import { useFarmData } from '@/features/farm/farm-context';
import { OnboardingModal } from '@/features/farm/onboarding-modal';
import { useLanguage } from '@/features/language/language-context';
import {
  buildMilkSeries,
  collectCalendarEvents,
  collectDueEvents,
  formatRupee,
  formatShortDate,
  offsetDateKey,
} from '@/services/farm-data';
import { calendarEventTitle } from '@/utils/farm-events';

const AVERAGE_RATE = 46;

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { state, addMilkEntry, addFeed, addHealthLog, clearSampleData } = useFarmData();
  const { language, t } = useLanguage();
  const unreadAlerts = useUnreadAlertCount();

  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [stripIdx, setStripIdx] = useState(0);
  const [activeModal, setActiveModal] = useState<null | 'milk' | 'feed' | 'animal' | 'health'>(null);
  const [confirmClearSample, setConfirmClearSample] = useState(false);

  // Quick-log Milk state
  const [milkLitres, setMilkLitres] = useState('');
  const [milkFat, setMilkFat] = useState('4.4');
  const [milkSnf, setMilkSnf] = useState('8.6');
  const [milkSession, setMilkSession] = useState<'am' | 'pm'>('am');

  // Quick-log Feed state
  const [feedType, setFeedType] = useState('Cattle pellet feed');
  const [feedQty, setFeedQty] = useState('50');
  const [feedCost, setFeedCost] = useState('');

  // Quick-log Health state
  const [healthAnimalId, setHealthAnimalId] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [medicine, setMedicine] = useState('');
  const [vetFee, setVetFee] = useState('');

  const hour = new Date().getHours();
  const greetingText =
    hour < 12 ? t('goodMorning') : hour < 17 ? t('goodAfternoon') : t('goodEvening');
  const firstName = user?.name?.split(' ')[0] ?? t('profileFallbackName');
  const todayKey = offsetDateKey(0);

  const milkSeries = useMemo(
    () => buildMilkSeries(state.milkEntries, rangeDays),
    [state.milkEntries, rangeDays]
  );

  const todayMilkRows = useMemo(
    () => state.milkEntries.filter((m) => m.date === todayKey),
    [state.milkEntries, todayKey]
  );
  const todayAm = todayMilkRows.filter((m) => m.session === 'am').reduce((s, r) => s + r.litres, 0);
  const todayPm = todayMilkRows.filter((m) => m.session === 'pm').reduce((s, r) => s + r.litres, 0);
  const todayTotal = todayAm + todayPm;
  const milkingCount = state.animals.filter((a) => a.status === 'milking').length;
  const healthTarget =
    state.animals.find((a) => a.id === healthAnimalId) ?? state.animals[0];

  const upcomingEvents = useMemo(
    () =>
      collectCalendarEvents(state)
        .filter((evt) => evt.date >= todayKey)
        .slice(0, 3),
    [state, todayKey]
  );

  const dueEvents = useMemo(() => {
    const summary = collectDueEvents(state, todayKey);
    const overdue = summary.overdue.slice(-3).reverse();
    const dueSoon = summary.dueSoon.slice(0, 4);
    return { overdue, dueSoon, total: summary.overdue.length + summary.dueSoon.length };
  }, [state, todayKey]);

  const activeAlert = state.govtAlerts[stripIdx % Math.max(1, state.govtAlerts.length)];
  const alertTone =
    activeAlert?.category === 'outbreak'
      ? { bg: colors.highSoft, fg: colors.high, icon: 'warning-outline' as const }
      : activeAlert?.category === 'camp'
        ? { bg: colors.accentSoft, fg: colors.primary, icon: 'medkit-outline' as const }
        : { bg: colors.infoSoft, fg: colors.info, icon: 'newspaper-outline' as const };

  function saveMilk() {
    const litres = parseFloat(milkLitres);
    if (!Number.isFinite(litres) || litres <= 0) return;
    addMilkEntry({
      date: todayKey,
      session: milkSession,
      litres,
      fat: parseFloat(milkFat) || 4.4,
      snf: parseFloat(milkSnf) || 8.6,
    });
    setMilkLitres('');
    setActiveModal(null);
  }

  function saveFeed() {
    const cost = parseFloat(feedCost);
    const qty = parseFloat(feedQty);
    if (!feedType.trim() || !Number.isFinite(cost) || cost <= 0) return;
    addFeed({
      date: todayKey,
      type: feedType.trim(),
      quantity: Number.isFinite(qty) && qty > 0 ? qty : 1,
      unit: 'kg',
      cost,
    });
    setFeedCost('');
    setActiveModal(null);
  }

  function saveHealth() {
    const target =
      state.animals.find((a) => a.id === healthAnimalId) ?? state.animals[0];
    if (!target || !symptoms.trim()) return;
    addHealthLog({
      animalId: target.id,
      date: todayKey,
      symptoms: symptoms.trim(),
      illness: 'Observation',
      medicine: medicine.trim() || t('pendingVetAdvice'),
      vetFee: parseFloat(vetFee) || 0,
      behaviorChange: symptoms.trim(),
    });
    setSymptoms('');
    setMedicine('');
    setVetFee('');
    setActiveModal(null);
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      {/* Top header with Profile avatar on the right */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <AppText variant="caption" color={colors.textMuted}>
            {greetingText}
          </AppText>
          <AppText variant="title" numberOfLines={1}>
            {firstName}
          </AppText>
          <View style={styles.villageRow}>
            <Ionicons name="location-outline" size={12} color={colors.textMuted} />
            <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={styles.villageText}>
              {user?.farmName || state.farmerVillage}
            </AppText>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              unreadAlerts > 0 ? `${t('alerts')}, ${unreadAlerts}` : t('alerts')
            }
            onPress={() => router.push('/alerts')}
            hitSlop={4}
            style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
            <Ionicons name="notifications-outline" size={19} color={colors.text} />
            {unreadAlerts > 0 ? <View style={styles.bellDot} /> : null}
          </Pressable>
          <ProfileAvatarButton size={40} />
        </View>
      </View>

      {state.isSampleData && state.onboardingComplete ? (
        <NoticeBanner
          title={t('sampleFarmTitle')}
          message={t('sampleFarmDesc')}
          tone="warning"
          icon="flask-outline"
          actionLabel={t('startFresh')}
          onAction={() => setConfirmClearSample(true)}
        />
      ) : null}

      {/* Slim Government News & Alert strip */}
      {state.govtAlertsEnabled && activeAlert ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setStripIdx((i) => (i + 1) % state.govtAlerts.length)}
          style={[styles.govtStrip, { backgroundColor: alertTone.bg }]}>
          <Ionicons name={alertTone.icon} size={18} color={alertTone.fg} />
          <View style={styles.govtBody}>
            <AppText variant="caption" style={{ color: alertTone.fg, fontWeight: '700' }}>
              {language === 'ta' ? activeAlert.titleTa : activeAlert.title}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
              {language === 'ta' ? activeAlert.summaryTa : activeAlert.summary}
            </AppText>
          </View>
          <View style={styles.dots}>
            {state.govtAlerts.map((item, idx) => (
              <View
                key={item.id}
                style={[
                  styles.dot,
                  { backgroundColor: idx === stripIdx ? alertTone.fg : colors.borderStrong },
                ]}
              />
            ))}
          </View>
        </Pressable>
      ) : null}

      {/* Minimal 2-up hero stats */}
      <View style={styles.kpiRow}>
        <Card style={styles.kpiCard}>
          <AppText variant="caption" color={colors.textMuted}>
            {t('todaysMilk')}
          </AppText>
          <AppText variant="title" color={colors.primary}>
            {todayTotal.toFixed(1)} L
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {t('morning')} {todayAm.toFixed(1)} · {t('evening')} {todayPm.toFixed(1)}
          </AppText>
        </Card>

        <Card style={styles.kpiCard}>
          <AppText variant="caption" color={colors.textMuted}>
            {t('estPayout')}
          </AppText>
          <AppText variant="title">{formatRupee(todayTotal * AVERAGE_RATE)}</AppText>
          <AppText variant="caption" color={colors.success}>
            {milkingCount} {t('milking')}
          </AppText>
        </Card>
      </View>

      {/* Single crisp Milk Yield chart */}
      <Card style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <View>
            <AppText variant="subheading">{t('milkYield')}</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {rangeDays === 7 ? t('last7Days') : t('last30Days')}
            </AppText>
          </View>
          <View style={styles.rangeToggle}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: rangeDays === 7 }}
              hitSlop={6}
              onPress={() => setRangeDays(7)}
              style={[styles.rangePill, rangeDays === 7 && styles.rangeActive]}>
              <AppText
                variant="tiny"
                color={rangeDays === 7 ? colors.textInverse : colors.textSecondary}>
                7D
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: rangeDays === 30 }}
              hitSlop={6}
              onPress={() => setRangeDays(30)}
              style={[styles.rangePill, rangeDays === 30 && styles.rangeActive]}>
              <AppText
                variant="tiny"
                color={rangeDays === 30 ? colors.textInverse : colors.textSecondary}>
                30D
              </AppText>
            </Pressable>
          </View>
        </View>
        <MilkYieldBarChart
          data={milkSeries}
          morningLabel={t('morning')}
          eveningLabel={t('evening')}
        />
      </Card>

      {/* Quick actions */}
      <View style={styles.section}>
        <AppText variant="smallStrong" color={colors.textSecondary}>
          {t('quickActions')}
        </AppText>
        <View style={styles.actionsGrid}>
          <QuickAction
            compact
            icon="water-outline"
            title={t('logMilk')}
            tone={colors.primary}
            soft={colors.accentSoft}
            onPress={() => setActiveModal('milk')}
          />
          <QuickAction
            compact
            icon="medkit-outline"
            title={t('logHealth')}
            tone={colors.high}
            soft={colors.highSoft}
            onPress={() => setActiveModal('health')}
          />
          <QuickAction
            compact
            icon="nutrition-outline"
            title={t('logFeed')}
            tone={colors.medium}
            soft={colors.mediumSoft}
            onPress={() => setActiveModal('feed')}
          />
          <QuickAction
            compact
            icon="add-circle-outline"
            title={t('addAnimal')}
            tone={colors.info}
            soft={colors.infoSoft}
            onPress={() => setActiveModal('animal')}
          />
        </View>
      </View>

      {/* Due & overdue */}
      {dueEvents.total > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <AppText variant="smallStrong" color={colors.textSecondary}>
              {t('dueAndOverdue')}
            </AppText>
            <Pressable onPress={() => router.push('/calendar')}>
              <AppText variant="caption" color={colors.primary} style={styles.linkText}>
                {t('viewCalendar')} →
              </AppText>
            </Pressable>
          </View>
          <Card padded={false} style={styles.agendaCard}>
            {[...dueEvents.overdue, ...dueEvents.dueSoon].map((evt, idx) => (
              <Pressable
                key={evt.id}
                accessibilityRole="button"
                onPress={() => router.push('/calendar')}
                style={[styles.agendaRow, idx > 0 && styles.rowBorder]}>
                <View
                  style={[
                    styles.evtDot,
                    {
                      backgroundColor:
                        evt.category === 'vaccine'
                          ? colors.medium
                          : evt.category === 'camp'
                            ? colors.high
                            : evt.category === 'breeding'
                              ? colors.info
                              : colors.accent,
                    },
                  ]}
                />
                <View style={styles.agendaText}>
                  <AppText variant="smallStrong" numberOfLines={1}>
                    {calendarEventTitle(evt, t)}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {formatShortDate(evt.date)}
                    {evt.animalTag ? ` · ${evt.animalTag}` : ''}
                  </AppText>
                </View>
                <DueBadge dateKey={evt.date} todayKey={todayKey} />
              </Pressable>
            ))}
          </Card>
        </View>
      ) : null}

      {/* Upcoming calendar agenda preview */}
      <View style={styles.section}>
        <View style={styles.sectionRow}>
          <AppText variant="smallStrong" color={colors.textSecondary}>
            {t('upcoming')}
          </AppText>
          <Pressable onPress={() => router.push('/calendar')}>
            <AppText variant="caption" color={colors.primary} style={styles.linkText}>
              {t('viewCalendar')} →
            </AppText>
          </Pressable>
        </View>
        <Card padded={false} style={styles.agendaCard}>
          {upcomingEvents.length === 0 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/calendar')}
              style={styles.agendaRow}>
              <View style={styles.agendaEmptyIcon}>
                <Ionicons name="calendar-clear-outline" size={17} color={colors.textMuted} />
              </View>
              <View style={styles.agendaText}>
                <AppText variant="smallStrong">{t('nothingScheduledTitle')}</AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {t('nothingScheduledDesc')}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>
          ) : (
            upcomingEvents.map((evt, idx) => (
              <Pressable
                key={evt.id}
                onPress={() => router.push('/calendar')}
                style={[styles.agendaRow, idx > 0 && styles.rowBorder]}>
                <View
                  style={[
                    styles.evtDot,
                    {
                      backgroundColor:
                        evt.category === 'vaccine'
                          ? colors.medium
                          : evt.category === 'camp'
                            ? colors.high
                            : evt.category === 'breeding'
                              ? colors.info
                              : colors.accent,
                    },
                  ]}
                />
                <View style={styles.agendaText}>
                  <AppText variant="smallStrong" numberOfLines={1}>
                    {calendarEventTitle(evt, t)}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {formatShortDate(evt.date)}
                    {evt.animalTag ? ` · ${evt.animalTag}` : ''}
                  </AppText>
                </View>
                <DueBadge dateKey={evt.date} todayKey={todayKey} />
              </Pressable>
            ))
          )}
        </Card>
      </View>

      {/* Quick-Log Milk Modal */}
      <EntryModal
        visible={activeModal === 'milk'}
        title={t('logMilkSlip')}
        subtitle={formatShortDate(todayKey)}
        onClose={() => setActiveModal(null)}>
        <View style={styles.sessionToggle}>
          <Pressable
            onPress={() => setMilkSession('am')}
            style={[styles.sessionBtn, milkSession === 'am' && styles.sessionActive]}>
            <AppText
              variant="smallStrong"
              color={milkSession === 'am' ? colors.textInverse : colors.text}>
              {t('morning')}
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setMilkSession('pm')}
            style={[styles.sessionBtn, milkSession === 'pm' && styles.sessionActive]}>
            <AppText
              variant="smallStrong"
              color={milkSession === 'pm' ? colors.textInverse : colors.text}>
              {t('evening')}
            </AppText>
          </Pressable>
        </View>
        <TextField
          label={t('litres')}
          value={milkLitres}
          onChangeText={setMilkLitres}
          placeholder="12.5"
          keyboardType="decimal-pad"
          required
        />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField
              label={t('fat')}
              value={milkFat}
              onChangeText={setMilkFat}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.col}>
            <TextField
              label={t('snf')}
              value={milkSnf}
              onChangeText={setMilkSnf}
              keyboardType="decimal-pad"
            />
          </View>
        </View>
        <Button label={t('saveMilkSlip')} onPress={saveMilk} fullWidth />
      </EntryModal>

      {/* Quick-Log Feed Modal */}
      <EntryModal
        visible={activeModal === 'feed'}
        title={t('feedExpenses')}
        onClose={() => setActiveModal(null)}>
        <TextField label={t('feedType')} value={feedType} onChangeText={setFeedType} required />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField
              label={t('quantityKg')}
              value={feedQty}
              onChangeText={setFeedQty}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.col}>
            <TextField
              label={t('cost')}
              value={feedCost}
              onChangeText={setFeedCost}
              placeholder="1500"
              keyboardType="decimal-pad"
              required
            />
          </View>
        </View>
        <Button label={t('saveFeedExpense')} onPress={saveFeed} fullWidth />
      </EntryModal>

      {/* Quick-Add Animal Modal */}
      <AnimalFormModal
        visible={activeModal === 'animal'}
        onClose={() => setActiveModal(null)}
      />

      {/* Quick-Log Health Modal */}
      <EntryModal
        visible={activeModal === 'health'}
        title={t('logHealth')}
        subtitle={
          healthTarget
            ? `${healthTarget.earTag}${healthTarget.name ? ` · ${healthTarget.name}` : ''}`
            : undefined
        }
        onClose={() => setActiveModal(null)}>
        {state.animals.length === 0 ? (
          <AppText variant="caption" color={colors.textMuted}>
            {t('addAnimalFirst')}
          </AppText>
        ) : (
          <View style={styles.animalPickRow}>
            {state.animals.map((animal) => {
              const selected = healthTarget?.id === animal.id;
              return (
                <Pressable
                  key={animal.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setHealthAnimalId(animal.id)}
                  style={[styles.animalPickPill, selected && styles.sessionActive]}>
                  <AppText
                    variant="caption"
                    color={selected ? colors.textInverse : colors.text}>
                    {animal.earTag}
                    {animal.name ? ` · ${animal.name}` : ''}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        )}
        <TextField
          label={t('symptoms')}
          value={symptoms}
          onChangeText={setSymptoms}
          placeholder={t('symptomsPlaceholder')}
          required
        />
        <TextField label={t('medicineGiven')} value={medicine} onChangeText={setMedicine} placeholder={t('optional')} />
        <TextField label={t('vetFee')} value={vetFee} onChangeText={setVetFee} keyboardType="decimal-pad" placeholder="0" />
        <Button label={t('addHealthNote')} onPress={saveHealth} fullWidth />
      </EntryModal>

      <OnboardingModal />

      <ConfirmDialog
        visible={confirmClearSample}
        title={t('clearSampleTitle')}
        message={t('clearSampleMessage')}
        confirmLabel={t('startFresh')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setConfirmClearSample(false)}
        onConfirm={() => {
          clearSampleData();
          setConfirmClearSample(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  headerText: {
    flex: 1,
    gap: 1,
    paddingRight: spacing.sm,
  },
  villageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  villageText: {
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.high,
  },
  govtStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  govtBody: {
    flex: 1,
    gap: 1,
  },
  dots: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  kpiCard: {
    flex: 1,
    minWidth: 140,
    gap: 4,
  },
  chartCard: {
    gap: spacing.md,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rangeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    padding: 2,
  },
  rangePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  rangeActive: {
    backgroundColor: colors.primary,
  },
  section: {
    gap: spacing.sm,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkText: {
    fontWeight: '700',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  agendaCard: {
    paddingHorizontal: spacing.md,
  },
  agendaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 56,
  },
  agendaEmptyIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  evtDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  agendaText: {
    flex: 1,
    gap: 2,
  },
  sessionToggle: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sessionBtn: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
  },
  sessionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  animalPickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  animalPickPill: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  col: {
    flex: 1,
  },
  pressed: {
    opacity: 0.74,
  },
});
