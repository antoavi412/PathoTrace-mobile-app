import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MilkYieldBarChart } from '@/components/charts/farm-charts';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EntryModal } from '@/components/ui/entry-modal';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/auth-context';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import {
  buildMilkSeries,
  collectCalendarEvents,
  formatRupee,
  formatShortDate,
  offsetDateKey,
} from '@/services/farm-data';
import type { AnimalSpecies } from '@/types/farm';

const AVERAGE_RATE = 46;

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { state, addMilkEntry, addFeed, addAnimal, addHealthLog } = useFarmData();
  const { language, t } = useLanguage();

  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [stripIdx, setStripIdx] = useState(0);
  const [activeModal, setActiveModal] = useState<null | 'milk' | 'feed' | 'animal' | 'health'>(null);

  // Quick-log Milk state
  const [milkLitres, setMilkLitres] = useState('');
  const [milkFat, setMilkFat] = useState('4.4');
  const [milkSnf, setMilkSnf] = useState('8.6');
  const [milkSession, setMilkSession] = useState<'am' | 'pm'>('am');

  // Quick-log Feed state
  const [feedType, setFeedType] = useState('Cattle pellet feed');
  const [feedQty, setFeedQty] = useState('50');
  const [feedCost, setFeedCost] = useState('');

  // Quick-add Animal state
  const [earTag, setEarTag] = useState('');
  const [animalName, setAnimalName] = useState('');
  const [species, setSpecies] = useState<AnimalSpecies>('cow');
  const [breed, setBreed] = useState('HF Cross');

  // Quick-log Health state
  const [symptoms, setSymptoms] = useState('');
  const [medicine, setMedicine] = useState('');
  const [vetFee, setVetFee] = useState('');

  const hour = new Date().getHours();
  const greetingText =
    hour < 12 ? t('goodMorning') : hour < 17 ? t('goodAfternoon') : t('goodEvening');
  const firstName = user?.name?.split(' ')[0] ?? 'Farmer';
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

  const upcomingEvents = useMemo(
    () =>
      collectCalendarEvents(state)
        .filter((evt) => evt.date >= todayKey)
        .slice(0, 3),
    [state, todayKey]
  );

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

  function saveAnimal() {
    if (!earTag.trim()) return;
    addAnimal({
      earTag: earTag.trim().toUpperCase(),
      name: animalName.trim() || undefined,
      species,
      breed: breed.trim() || (species === 'cow' ? 'HF Cross' : 'Murrah'),
      ageMonths: 36,
      sex: 'female',
      calvingCount: 1,
      status: 'milking',
    });
    setEarTag('');
    setAnimalName('');
    setActiveModal(null);
  }

  function saveHealth() {
    const target = state.animals[0];
    if (!target || !symptoms.trim()) return;
    addHealthLog({
      animalId: target.id,
      date: todayKey,
      symptoms: symptoms.trim(),
      illness: 'Observation',
      medicine: medicine.trim() || 'Pending vet advice',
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
          <AppText variant="title">{firstName}</AppText>
          <View style={styles.villageRow}>
            <Ionicons name="location-outline" size={12} color={colors.textMuted} />
            <AppText variant="caption" color={colors.textSecondary}>
              {user?.farmName || state.farmerVillage}
            </AppText>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Alerts"
            onPress={() => router.push('/alerts')}
            style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
            <Ionicons name="notifications-outline" size={19} color={colors.text} />
            {state.govtAlerts.length > 0 ? <View style={styles.bellDot} /> : null}
          </Pressable>
          <ProfileAvatarButton size={40} />
        </View>
      </View>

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
              {rangeDays === 7 ? 'Last 7 days' : 'Last 30 days'}
            </AppText>
          </View>
          <View style={styles.rangeToggle}>
            <Pressable
              onPress={() => setRangeDays(7)}
              style={[styles.rangePill, rangeDays === 7 && styles.rangeActive]}>
              <AppText
                variant="tiny"
                color={rangeDays === 7 ? colors.textInverse : colors.textSecondary}>
                7D
              </AppText>
            </Pressable>
            <Pressable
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
        <View style={styles.actionsRow}>
          {[
            { key: 'milk' as const, icon: 'water-outline' as const, label: t('logMilk') },
            { key: 'health' as const, icon: 'medkit-outline' as const, label: t('logHealth') },
            { key: 'feed' as const, icon: 'nutrition-outline' as const, label: t('logFeed') },
            { key: 'animal' as const, icon: 'add-outline' as const, label: t('addAnimal') },
          ].map((act) => (
            <Pressable
              key={act.key}
              accessibilityRole="button"
              onPress={() => setActiveModal(act.key)}
              style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}>
              <View style={styles.actionCircle}>
                <Ionicons name={act.icon} size={20} color={colors.primary} />
              </View>
              <AppText variant="caption" color={colors.text}>
                {act.label}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>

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
          {upcomingEvents.map((evt, idx) => (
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
                  {evt.title}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {formatShortDate(evt.date)}
                  {evt.animalTag ? ` · ${evt.animalTag}` : ''}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>
          ))}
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
        <Button label="Save milk slip" onPress={saveMilk} fullWidth />
      </EntryModal>

      {/* Quick-Log Feed Modal */}
      <EntryModal
        visible={activeModal === 'feed'}
        title={t('feedExpenses')}
        onClose={() => setActiveModal(null)}>
        <TextField label="Feed type" value={feedType} onChangeText={setFeedType} required />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField
              label="Quantity (kg)"
              value={feedQty}
              onChangeText={setFeedQty}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.col}>
            <TextField
              label="Cost (₹)"
              value={feedCost}
              onChangeText={setFeedCost}
              placeholder="1500"
              keyboardType="decimal-pad"
              required
            />
          </View>
        </View>
        <Button label="Save feed expense" onPress={saveFeed} fullWidth />
      </EntryModal>

      {/* Quick-Add Animal Modal */}
      <EntryModal
        visible={activeModal === 'animal'}
        title={t('addAnimal')}
        onClose={() => setActiveModal(null)}>
        <View style={styles.sessionToggle}>
          <Pressable
            onPress={() => setSpecies('cow')}
            style={[styles.sessionBtn, species === 'cow' && styles.sessionActive]}>
            <AppText
              variant="smallStrong"
              color={species === 'cow' ? colors.textInverse : colors.text}>
              {t('cow')}
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setSpecies('buffalo')}
            style={[styles.sessionBtn, species === 'buffalo' && styles.sessionActive]}>
            <AppText
              variant="smallStrong"
              color={species === 'buffalo' ? colors.textInverse : colors.text}>
              {t('buffalo')}
            </AppText>
          </Pressable>
        </View>
        <TextField
          label="Ear tag number"
          value={earTag}
          onChangeText={setEarTag}
          placeholder="TN-ER-0540"
          autoCapitalize="characters"
          required
        />
        <TextField label="Name (optional)" value={animalName} onChangeText={setAnimalName} placeholder="Nila" />
        <TextField label="Breed" value={breed} onChangeText={setBreed} placeholder="HF Cross / Murrah" />
        <Button label="Add to herd" onPress={saveAnimal} fullWidth />
      </EntryModal>

      {/* Quick-Log Health Modal */}
      <EntryModal
        visible={activeModal === 'health'}
        title={t('logHealth')}
        subtitle={state.animals[0] ? `${state.animals[0].earTag} · ${state.animals[0].name ?? ''}` : undefined}
        onClose={() => setActiveModal(null)}>
        <TextField
          label="Symptoms / behavior change"
          value={symptoms}
          onChangeText={setSymptoms}
          placeholder="Low feed intake, restless…"
          required
        />
        <TextField label="Medicine given" value={medicine} onChangeText={setMedicine} placeholder="Optional" />
        <TextField label="Vet fee (₹)" value={vetFee} onChangeText={setVetFee} keyboardType="decimal-pad" placeholder="0" />
        <Button label="Save health note" onPress={saveHealth} fullWidth />
      </EntryModal>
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
    gap: 1,
  },
  villageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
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
    gap: spacing.md,
  },
  kpiCard: {
    flex: 1,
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
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
  },
  actionCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agendaCard: {
    paddingHorizontal: spacing.md,
  },
  agendaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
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
