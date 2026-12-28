import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MilkYieldBarChart } from '@/components/charts/farm-charts';
import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EntryModal } from '@/components/ui/entry-modal';
import { Screen } from '@/components/ui/screen';
import { EmptyState } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import {
  buildMilkSeries,
  formatAgeLabel,
  formatRupee,
  formatShortDate,
  offsetDateKey,
} from '@/services/farm-data';

type DetailTab = 'overview' | 'milk' | 'health' | 'breeding';

export default function AnimalDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { state, addMilkEntry, addVaccination, addHealthLog, addBreeding } = useFarmData();
  const { t } = useLanguage();

  const [tab, setTab] = useState<DetailTab>('overview');
  const [modal, setModal] = useState<null | 'milk' | 'vaccine' | 'health' | 'breeding'>(null);

  // Milk log form
  const [session, setSession] = useState<'am' | 'pm'>('am');
  const [litres, setLitres] = useState('');
  const [fat, setFat] = useState('4.4');
  const [snf, setSnf] = useState('8.6');

  // Vaccine form
  const [vaccineName, setVaccineName] = useState('FMD (Foot & Mouth)');
  const [nextDue, setNextDue] = useState(offsetDateKey(180));

  // Health form
  const [symptoms, setSymptoms] = useState('');
  const [illness, setIllness] = useState('');
  const [medicine, setMedicine] = useState('');
  const [vetFee, setVetFee] = useState('');
  const [behaviorChange, setBehaviorChange] = useState('');

  // Breeding form
  const [heatDate, setHeatDate] = useState(offsetDateKey(0));
  const [aiDate, setAiDate] = useState(offsetDateKey(1));
  const [bullId, setBullId] = useState('');

  const animal = state.animals.find((a) => a.id === id);

  const milkSeries = useMemo(
    () => (animal ? buildMilkSeries(state.milkEntries, 7, animal.id) : []),
    [state.milkEntries, animal]
  );

  if (!animal) {
    return (
      <Screen>
        <AppHeader title="Animal" showBack />
        <EmptyState
          icon="paw-outline"
          title="Animal not found"
          message="This record may have been removed."
          actionLabel="Back to herd"
          onAction={() => router.replace('/herd')}
        />
      </Screen>
    );
  }

  const todayKey = offsetDateKey(0);
  const animalMilkAll = state.milkEntries
    .filter((m) => m.animalId === animal.id)
    .sort((a, b) => {
      const byDate = b.date.localeCompare(a.date);
      if (byDate !== 0) return byDate;
      return b.session.localeCompare(a.session);
    });
  const animalMilk = animalMilkAll.slice(0, 14);
  const animalVaccines = state.vaccinations.filter((v) => v.animalId === animal.id);
  const animalHealth = state.healthLogs.filter((h) => h.animalId === animal.id);
  const animalBreeding = state.breeding.filter((b) => b.animalId === animal.id);
  const todayMilk = animalMilkAll.filter((m) => m.date === todayKey);
  const todayTotal = todayMilk.reduce((s, r) => s + r.litres, 0);

  function saveMilk() {
    if (!animal) return;
    const val = parseFloat(litres);
    if (!Number.isFinite(val) || val <= 0) return;
    addMilkEntry({
      animalId: animal.id,
      date: offsetDateKey(0),
      session,
      litres: val,
      fat: parseFloat(fat) || 4.4,
      snf: parseFloat(snf) || 8.6,
    });
    setLitres('');
    setModal(null);
  }

  function saveVaccine() {
    if (!animal || !vaccineName.trim()) return;
    addVaccination({
      animalId: animal.id,
      vaccine: vaccineName.trim(),
      date: offsetDateKey(0),
      nextDueDate: nextDue.trim() || offsetDateKey(180),
    });
    setModal(null);
  }

  function saveHealth() {
    if (!animal || !symptoms.trim()) return;
    addHealthLog({
      animalId: animal.id,
      date: offsetDateKey(0),
      symptoms: symptoms.trim(),
      illness: illness.trim() || 'Checkup',
      medicine: medicine.trim() || 'Observation',
      injectionDate: offsetDateKey(0),
      vetFee: parseFloat(vetFee) || 0,
      behaviorChange: behaviorChange.trim() || undefined,
    });
    setSymptoms('');
    setIllness('');
    setMedicine('');
    setVetFee('');
    setBehaviorChange('');
    setModal(null);
  }

  function saveBreeding() {
    if (!animal || !heatDate.trim()) return;
    addBreeding({
      animalId: animal.id,
      heatDate: heatDate.trim(),
      inseminationDate: aiDate.trim() || undefined,
      bullOrSemenId: bullId.trim() || undefined,
      pregnancyCheck: 'pending',
    });
    setBullId('');
    setModal(null);
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader
        title={animal.earTag}
        subtitle={animal.name ?? animal.breed}
        showBack
      />

      {/* Minimal animal header card */}
      <Card style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.avatar}>
            <MaterialCommunityIcons name="cow" size={30} color={colors.primary} />
          </View>
          <View style={styles.heroText}>
            <AppText variant="heading">
              {animal.name ? `${animal.name} (${animal.earTag})` : animal.earTag}
            </AppText>
            <AppText variant="small" color={colors.textSecondary}>
              {animal.species === 'cow' ? t('cow') : t('buffalo')} · {animal.breed} ·{' '}
              {animal.sex === 'female' ? 'Female' : 'Male'}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {formatAgeLabel(animal.ageMonths, t('yrs'))} · {animal.calvingCount} {t('calvings')}
            </AppText>
          </View>
        </View>
        <View style={styles.quickMetrics}>
          <View style={styles.metric}>
            <AppText variant="caption" color={colors.textMuted}>
              {t('todaysMilk')}
            </AppText>
            <AppText variant="subheading" color={colors.primary}>
              {todayTotal.toFixed(1)} L
            </AppText>
          </View>
          <View style={styles.metricSep} />
          <View style={styles.metric}>
            <AppText variant="caption" color={colors.textMuted}>
              {t('vaccinations')}
            </AppText>
            <AppText variant="subheading">
              {animalVaccines[0] ? formatShortDate(animalVaccines[0].nextDueDate) : '—'}
            </AppText>
          </View>
          <View style={styles.metricSep} />
          <View style={styles.metric}>
            <AppText variant="caption" color={colors.textMuted}>
              Status
            </AppText>
            <AppText
              variant="subheading"
              color={animal.status === 'attention' ? colors.high : colors.success}>
              {animal.status.charAt(0).toUpperCase() + animal.status.slice(1)}
            </AppText>
          </View>
        </View>
      </Card>

      {/* Clean horizontal tabs */}
      <View style={styles.tabs}>
        {(
          [
            { id: 'overview', label: t('overview') },
            { id: 'milk', label: t('milk') },
            { id: 'health', label: t('health') },
            { id: 'breeding', label: t('breeding') },
          ] as { id: DetailTab; label: string }[]
        ).map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={() => setTab(item.id)}
            style={[styles.tabPill, tab === item.id && styles.tabActive]}>
            <AppText
              variant="caption"
              color={tab === item.id ? colors.textInverse : colors.textSecondary}
              style={styles.tabText}>
              {item.label}
            </AppText>
          </Pressable>
        ))}
      </View>

      {tab === 'overview' ? (
        <View style={styles.stack}>
          <Card style={styles.sectionCard}>
            <AppText variant="subheading">7-day milk yield</AppText>
            <MilkYieldBarChart
              data={milkSeries}
              height={120}
              morningLabel={t('morning')}
              eveningLabel={t('evening')}
            />
          </Card>

          {animalHealth[0]?.behaviorChange ? (
            <Card style={styles.alertCard}>
              <View style={styles.alertHead}>
                <Ionicons name="warning-outline" size={18} color={colors.high} />
                <AppText variant="smallStrong" color={colors.high}>
                  {t('behaviorNote')}
                </AppText>
              </View>
              <AppText variant="small" color={colors.text}>
                {animalHealth[0].behaviorChange}
              </AppText>
            </Card>
          ) : null}

          <Card style={styles.sectionCard}>
            <AppText variant="subheading">Record summary</AppText>
            <View style={styles.kvRow}>
              <AppText variant="small" color={colors.textSecondary}>
                Next vaccine
              </AppText>
              <AppText variant="smallStrong">
                {animalVaccines[0]
                  ? `${animalVaccines[0].vaccine} · ${formatShortDate(animalVaccines[0].nextDueDate)}`
                  : 'None scheduled'}
              </AppText>
            </View>
            <View style={styles.divider} />
            <View style={styles.kvRow}>
              <AppText variant="small" color={colors.textSecondary}>
                Latest medicine
              </AppText>
              <AppText variant="smallStrong">
                {animalHealth[0]?.medicine ?? 'No recent treatment'}
              </AppText>
            </View>
            <View style={styles.divider} />
            <View style={styles.kvRow}>
              <AppText variant="small" color={colors.textSecondary}>
                {t('expectedCalving')}
              </AppText>
              <AppText variant="smallStrong">
                {animalBreeding[0]?.expectedCalvingDate
                  ? formatShortDate(animalBreeding[0].expectedCalvingDate)
                  : 'Not recorded'}
              </AppText>
            </View>
          </Card>
        </View>
      ) : null}

      {tab === 'milk' ? (
        <View style={styles.stack}>
          <Button
            label={t('logMilkSlip')}
            icon="add-circle-outline"
            onPress={() => setModal('milk')}
            fullWidth
          />
          <Card padded={false} style={styles.listCard}>
            {animalMilk.length === 0 ? (
              <AppText variant="small" color={colors.textSecondary} style={styles.emptyPad}>
                No milk records for this animal yet.
              </AppText>
            ) : (
              animalMilk.map((m, idx) => (
                <View key={m.id} style={[styles.itemRow, idx > 0 && styles.divider]}>
                  <View>
                    <AppText variant="smallStrong">
                      {formatShortDate(m.date)} · {m.session === 'am' ? t('morning') : t('evening')}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      Fat {m.fat.toFixed(1)}% · SNF {m.snf.toFixed(1)}%
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong" color={colors.primary}>
                    {m.litres.toFixed(1)} L
                  </AppText>
                </View>
              ))
            )}
          </Card>
        </View>
      ) : null}

      {tab === 'health' ? (
        <View style={styles.stack}>
          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Button
                label="+ Health"
                variant="secondary"
                onPress={() => setModal('health')}
                fullWidth
              />
            </View>
            <View style={styles.col}>
              <Button
                label="+ Vaccine"
                onPress={() => setModal('vaccine')}
                fullWidth
              />
            </View>
          </View>

          <AppText variant="smallStrong" color={colors.textSecondary}>
            {t('vaccinations')}
          </AppText>
          <Card padded={false} style={styles.listCard}>
            {animalVaccines.length === 0 ? (
              <AppText variant="small" color={colors.textSecondary} style={styles.emptyPad}>
                No vaccinations recorded.
              </AppText>
            ) : (
              animalVaccines.map((v, idx) => (
                <View key={v.id} style={[styles.itemRow, idx > 0 && styles.divider]}>
                  <View style={styles.flex1}>
                    <AppText variant="smallStrong">{v.vaccine}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {t('lastGiven')}: {formatShortDate(v.date)}
                    </AppText>
                  </View>
                  <View style={styles.dueBadge}>
                    <AppText variant="tiny" color={colors.warning}>
                      {t('nextDue')} {formatShortDate(v.nextDueDate)}
                    </AppText>
                  </View>
                </View>
              ))
            )}
          </Card>

          <AppText variant="smallStrong" color={colors.textSecondary}>
            {t('health')} & {t('vetFee')}
          </AppText>
          <Card padded={false} style={styles.listCard}>
            {animalHealth.length === 0 ? (
              <AppText variant="small" color={colors.textSecondary} style={styles.emptyPad}>
                No health logs recorded.
              </AppText>
            ) : (
              animalHealth.map((h, idx) => (
                <View key={h.id} style={[styles.itemCol, idx > 0 && styles.divider]}>
                  <View style={styles.itemHead}>
                    <AppText variant="smallStrong">{h.illness}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {formatShortDate(h.date)} · {formatRupee(h.vetFee)}
                    </AppText>
                  </View>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {h.symptoms}
                  </AppText>
                  <AppText variant="caption" color={colors.primary}>
                    Medicine: {h.medicine}
                  </AppText>
                </View>
              ))
            )}
          </Card>
        </View>
      ) : null}

      {tab === 'breeding' ? (
        <View style={styles.stack}>
          <Button
            label="Add breeding record"
            icon="add-circle-outline"
            onPress={() => setModal('breeding')}
            fullWidth
          />
          <Card padded={false} style={styles.listCard}>
            {animalBreeding.length === 0 ? (
              <AppText variant="small" color={colors.textSecondary} style={styles.emptyPad}>
                No breeding records yet.
              </AppText>
            ) : (
              animalBreeding.map((b, idx) => (
                <View key={b.id} style={[styles.itemCol, idx > 0 && styles.divider]}>
                  <View style={styles.kvRow}>
                    <AppText variant="small" color={colors.textSecondary}>
                      {t('heatDate')}
                    </AppText>
                    <AppText variant="smallStrong">{formatShortDate(b.heatDate)}</AppText>
                  </View>
                  <View style={styles.kvRow}>
                    <AppText variant="small" color={colors.textSecondary}>
                      {t('aiDate')}
                    </AppText>
                    <AppText variant="smallStrong">
                      {b.inseminationDate ? formatShortDate(b.inseminationDate) : '—'}
                    </AppText>
                  </View>
                  <View style={styles.kvRow}>
                    <AppText variant="small" color={colors.textSecondary}>
                      {t('bullSemen')}
                    </AppText>
                    <AppText variant="smallStrong">{b.bullOrSemenId ?? '—'}</AppText>
                  </View>
                  <View style={styles.kvRow}>
                    <AppText variant="small" color={colors.textSecondary}>
                      {t('pregnancyCheck')}
                    </AppText>
                    <AppText
                      variant="smallStrong"
                      color={b.pregnancyCheck === 'positive' ? colors.success : colors.warning}>
                      {(b.pregnancyCheck ?? 'pending').toUpperCase()}
                    </AppText>
                  </View>
                  {b.expectedCalvingDate ? (
                    <View style={styles.kvRow}>
                      <AppText variant="small" color={colors.textSecondary}>
                        {t('expectedCalving')}
                      </AppText>
                      <AppText variant="smallStrong" color={colors.info}>
                        {formatShortDate(b.expectedCalvingDate)}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              ))
            )}
          </Card>
        </View>
      ) : null}

      {/* Modals */}
      <EntryModal visible={modal === 'milk'} title={t('logMilkSlip')} onClose={() => setModal(null)}>
        <View style={styles.twoCol}>
          <Pressable
            onPress={() => setSession('am')}
            style={[styles.toggleBtn, session === 'am' && styles.toggleActive]}>
            <AppText variant="smallStrong" color={session === 'am' ? colors.textInverse : colors.text}>
              {t('morning')}
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setSession('pm')}
            style={[styles.toggleBtn, session === 'pm' && styles.toggleActive]}>
            <AppText variant="smallStrong" color={session === 'pm' ? colors.textInverse : colors.text}>
              {t('evening')}
            </AppText>
          </Pressable>
        </View>
        <TextField label={t('litres')} value={litres} onChangeText={setLitres} keyboardType="decimal-pad" required />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField label={t('fat')} value={fat} onChangeText={setFat} keyboardType="decimal-pad" />
          </View>
          <View style={styles.col}>
            <TextField label={t('snf')} value={snf} onChangeText={setSnf} keyboardType="decimal-pad" />
          </View>
        </View>
        <Button label="Save milk" onPress={saveMilk} fullWidth />
      </EntryModal>

      <EntryModal visible={modal === 'vaccine'} title="Add vaccination" onClose={() => setModal(null)}>
        <TextField label="Vaccine name" value={vaccineName} onChangeText={setVaccineName} required />
        <TextField label="Next due date (YYYY-MM-DD)" value={nextDue} onChangeText={setNextDue} required />
        <Button label="Save vaccination" onPress={saveVaccine} fullWidth />
      </EntryModal>

      <EntryModal visible={modal === 'health'} title="Add health log" onClose={() => setModal(null)}>
        <TextField label="Symptoms" value={symptoms} onChangeText={setSymptoms} required />
        <TextField label="Illness / finding" value={illness} onChangeText={setIllness} />
        <TextField label="Medicine" value={medicine} onChangeText={setMedicine} />
        <TextField label="Vet fee (₹)" value={vetFee} onChangeText={setVetFee} keyboardType="decimal-pad" />
        <TextField label="Behavior change (optional)" value={behaviorChange} onChangeText={setBehaviorChange} />
        <Button label="Save health log" onPress={saveHealth} fullWidth />
      </EntryModal>

      <EntryModal visible={modal === 'breeding'} title="Add breeding entry" onClose={() => setModal(null)}>
        <TextField label="Heat date (YYYY-MM-DD)" value={heatDate} onChangeText={setHeatDate} required />
        <TextField label="AI / insemination date" value={aiDate} onChangeText={setAiDate} />
        <TextField label="Bull / semen ID" value={bullId} onChangeText={setBullId} placeholder="HF-X-9012" />
        <Button label="Save breeding entry" onPress={saveBreeding} fullWidth />
      </EntryModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.huge,
    gap: spacing.md,
  },
  heroCard: {
    gap: spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: {
    flex: 1,
    gap: 2,
  },
  quickMetrics: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  metric: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricSep: {
    width: 1,
    backgroundColor: colors.border,
  },
  tabs: {
    flexDirection: 'row',
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    padding: 3,
    borderRadius: radius.pill,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontWeight: '700',
  },
  stack: {
    gap: spacing.md,
  },
  sectionCard: {
    gap: spacing.md,
  },
  alertCard: {
    backgroundColor: colors.highSoft,
    borderColor: '#F3C7C1',
    gap: 4,
  },
  alertHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  listCard: {
    paddingHorizontal: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  itemCol: {
    paddingVertical: spacing.md,
    gap: 4,
  },
  itemHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  dueBadge: {
    backgroundColor: colors.warningSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  flex1: {
    flex: 1,
  },
  emptyPad: {
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  col: {
    flex: 1,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
});
