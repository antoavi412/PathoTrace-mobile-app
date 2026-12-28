import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { MilkYieldBarChart } from '@/components/charts/farm-charts';
import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DueBadge } from '@/components/ui/due-badge';
import { EntryModal } from '@/components/ui/entry-modal';
import { PhotoPicker } from '@/components/ui/photo-picker';
import { RowActions } from '@/components/ui/row-actions';
import { Screen } from '@/components/ui/screen';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { StatusBadge } from '@/components/ui/status-badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/auth-context';
import { useObservations } from '@/features/cow/use-cow-records';
import { AnimalFormModal } from '@/features/farm/animal-form-modal';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import { AddObservationModal } from '@/features/vet/add-observation-modal';
import {
  buildMilkSeries,
  dryOffDateFromCalving,
  expectedCalvingFromAi,
  formatAgeLabel,
  formatRupee,
  formatShortDate,
  isValidDateKey,
  offsetDateKey,
} from '@/services/farm-data';
import { deleteStoredPhoto } from '@/services/photos';
import type {
  AnimalStatus,
  BreedingEntry,
  HealthLogEntry,
  MilkEntry,
  VaccinationEntry,
} from '@/types/farm';
import { canAddVeterinaryObservation } from '@/utils/permissions';
import { relativeTime } from '@/utils/format';

type DetailTab = 'overview' | 'milk' | 'health' | 'breeding';
type EntryModalKind = null | 'milk' | 'vaccine' | 'health' | 'breeding' | 'profile';
type PendingDelete =
  | { kind: 'animal' }
  | { kind: 'milk'; id: string }
  | { kind: 'vaccine'; id: string }
  | { kind: 'health'; id: string }
  | { kind: 'breeding'; id: string };

export default function AnimalDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user } = useAuth();
  const {
    state,
    loaded,
    addMilkEntry,
    updateMilkEntry,
    deleteMilkEntry,
    addVaccination,
    updateVaccination,
    deleteVaccination,
    addHealthLog,
    updateHealthLog,
    deleteHealthLog,
    addBreeding,
    updateBreeding,
    deleteBreeding,
    deleteAnimal,
  } = useFarmData();
  const { t, language } = useLanguage();

  const [tab, setTab] = useState<DetailTab>('overview');
  const [modal, setModal] = useState<EntryModalKind>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [observing, setObserving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  const [editingMilk, setEditingMilk] = useState<MilkEntry | null>(null);
  const [editingVaccine, setEditingVaccine] = useState<VaccinationEntry | null>(null);
  const [editingHealth, setEditingHealth] = useState<HealthLogEntry | null>(null);
  const [editingBreeding, setEditingBreeding] = useState<BreedingEntry | null>(null);

  // Milk log form
  const [milkDate, setMilkDate] = useState(offsetDateKey(0));
  const [session, setSession] = useState<'am' | 'pm'>('am');
  const [litres, setLitres] = useState('');
  const [fat, setFat] = useState('4.4');
  const [snf, setSnf] = useState('8.6');

  // Vaccine form
  const [vaccineName, setVaccineName] = useState('FMD (Foot & Mouth)');
  const [vaccineDate, setVaccineDate] = useState(offsetDateKey(0));
  const [nextDue, setNextDue] = useState(offsetDateKey(180));

  // Health form
  const [healthDate, setHealthDate] = useState(offsetDateKey(0));
  const [symptoms, setSymptoms] = useState('');
  const [illness, setIllness] = useState('');
  const [medicine, setMedicine] = useState('');
  const [vetFee, setVetFee] = useState('');
  const [behaviorChange, setBehaviorChange] = useState('');
  const [healthPhoto, setHealthPhoto] = useState<string | undefined>(undefined);

  // Breeding form
  const [heatDate, setHeatDate] = useState(offsetDateKey(0));
  const [aiDate, setAiDate] = useState(offsetDateKey(1));
  const [bullId, setBullId] = useState('');
  const [pregnancyCheck, setPregnancyCheck] = useState<'pending' | 'positive' | 'negative'>(
    'pending'
  );
  const [pregnancyDate, setPregnancyDate] = useState('');
  const [expectedCalvingDate, setExpectedCalvingDate] = useState('');
  const [calvingDate, setCalvingDate] = useState('');

  const animal = state.animals.find((a) => a.id === id || a.earTag === id);
  const animalId = animal?.id;
  const observationsQuery = useObservations(animalId);
  const observations = useMemo(
    () => observationsQuery.data?.data ?? [],
    [observationsQuery.data]
  );

  const milkSeries = useMemo(
    () => (animal ? buildMilkSeries(state.milkEntries, 7, animal.id) : []),
    [state.milkEntries, animal]
  );

  const animalAssessments = useMemo(
    () =>
      animalId
        ? state.assessments
            .filter((item) => item.cowId === animalId)
            .sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            )
        : [],
    [state.assessments, animalId]
  );

  function statusLabel(status: AnimalStatus): string {
    switch (status) {
      case 'milking':
        return t('statusMilking');
      case 'pregnant':
        return t('statusPregnant');
      case 'attention':
        return t('statusAttention');
      default:
        return t('statusDry');
    }
  }

  function openMilkModal(entry?: MilkEntry) {
    setFormError(null);
    setEditingMilk(entry ?? null);
    setMilkDate(entry?.date ?? offsetDateKey(0));
    setSession(entry?.session ?? 'am');
    setLitres(entry ? String(entry.litres) : '');
    setFat(entry ? String(entry.fat) : '4.4');
    setSnf(entry ? String(entry.snf) : '8.6');
    setModal('milk');
  }

  function openVaccineModal(entry?: VaccinationEntry) {
    setFormError(null);
    setEditingVaccine(entry ?? null);
    setVaccineName(entry?.vaccine ?? 'FMD (Foot & Mouth)');
    setVaccineDate(entry?.date ?? offsetDateKey(0));
    setNextDue(entry?.nextDueDate ?? offsetDateKey(180));
    setModal('vaccine');
  }

  function openHealthModal(entry?: HealthLogEntry) {
    setFormError(null);
    setEditingHealth(entry ?? null);
    setHealthDate(entry?.date ?? offsetDateKey(0));
    setSymptoms(entry?.symptoms ?? '');
    setIllness(entry?.illness ?? '');
    setMedicine(entry?.medicine ?? '');
    setVetFee(entry ? String(entry.vetFee) : '');
    setBehaviorChange(entry?.behaviorChange ?? '');
    setHealthPhoto(entry?.photoUri);
    setModal('health');
  }

  function handleHealthPhotoChange(nextUri?: string) {
    if (healthPhoto && healthPhoto !== nextUri && healthPhoto !== editingHealth?.photoUri) {
      void deleteStoredPhoto(healthPhoto);
    }
    setHealthPhoto(nextUri);
  }

  function closeHealthModal() {
    if (healthPhoto && healthPhoto !== editingHealth?.photoUri) {
      void deleteStoredPhoto(healthPhoto);
    }
    setEditingHealth(null);
    setHealthPhoto(undefined);
    setModal(null);
  }

  function openBreedingModal(entry?: BreedingEntry) {
    setFormError(null);
    setEditingBreeding(entry ?? null);
    setHeatDate(entry?.heatDate ?? offsetDateKey(0));
    setAiDate(entry?.inseminationDate ?? offsetDateKey(1));
    setBullId(entry?.bullOrSemenId ?? '');
    setPregnancyCheck(entry?.pregnancyCheck ?? 'pending');
    setPregnancyDate(entry?.pregnancyDate ?? '');
    setExpectedCalvingDate(entry?.expectedCalvingDate ?? '');
    setCalvingDate(entry?.calvingDate ?? '');
    setModal('breeding');
  }

  function handleAiDateChange(value: string) {
    setAiDate(value);
    const derived = expectedCalvingFromAi(value.trim());
    if (derived) setExpectedCalvingDate(derived);
  }

  function saveMilk() {
    if (!animal) return;
    const val = parseFloat(litres);
    if (!isValidDateKey(milkDate.trim())) {
      setFormError(t('dateInvalid'));
      return;
    }
    if (!Number.isFinite(val) || val <= 0) {
      setFormError(t('litresRequired'));
      return;
    }
    const payload = {
      animalId: animal.id,
      date: milkDate.trim(),
      session,
      litres: val,
      fat: parseFloat(fat) || 4.4,
      snf: parseFloat(snf) || 8.6,
    };
    if (editingMilk) {
      updateMilkEntry(editingMilk.id, payload);
    } else {
      addMilkEntry(payload);
    }
    setLitres('');
    setEditingMilk(null);
    setModal(null);
  }

  function saveVaccine() {
    if (!animal || !vaccineName.trim()) return;
    if (!isValidDateKey(vaccineDate.trim()) || !isValidDateKey(nextDue.trim())) {
      setFormError(t('dateInvalid'));
      return;
    }
    const payload = {
      animalId: animal.id,
      vaccine: vaccineName.trim(),
      date: vaccineDate.trim(),
      nextDueDate: nextDue.trim(),
    };
    if (editingVaccine) {
      updateVaccination(editingVaccine.id, payload);
    } else {
      addVaccination(payload);
    }
    setEditingVaccine(null);
    setModal(null);
  }

  function saveHealth() {
    if (!animal || !symptoms.trim()) return;
    if (!isValidDateKey(healthDate.trim())) {
      setFormError(t('dateInvalid'));
      return;
    }
    const payload = {
      animalId: animal.id,
      date: healthDate.trim(),
      symptoms: symptoms.trim(),
      illness: illness.trim() || t('checkupFallback'),
      medicine: medicine.trim() || t('observationFallback'),
      injectionDate: healthDate.trim(),
      vetFee: parseFloat(vetFee) || 0,
      behaviorChange: behaviorChange.trim() || undefined,
      photoUri: healthPhoto,
    };
    if (editingHealth) {
      updateHealthLog(editingHealth.id, payload);
    } else {
      addHealthLog(payload);
    }
    setSymptoms('');
    setIllness('');
    setMedicine('');
    setVetFee('');
    setBehaviorChange('');
    setHealthPhoto(undefined);
    setEditingHealth(null);
    setModal(null);
  }

  function saveBreeding() {
    if (!animal) return;
    const heat = heatDate.trim();
    if (!isValidDateKey(heat)) {
      setFormError(t('dateInvalid'));
      return;
    }
    const ai = aiDate.trim() || undefined;
    const pregDate = pregnancyDate.trim() || undefined;
    const expected = expectedCalvingDate.trim() || undefined;
    const calved = calvingDate.trim() || undefined;
    if (
      (ai && !isValidDateKey(ai)) ||
      (pregDate && !isValidDateKey(pregDate)) ||
      (expected && !isValidDateKey(expected)) ||
      (calved && !isValidDateKey(calved))
    ) {
      setFormError(t('dateInvalid'));
      return;
    }
    const derivedExpected =
      pregnancyCheck === 'negative'
        ? undefined
        : expected ?? (ai ? expectedCalvingFromAi(ai) : undefined);
    const payload = {
      animalId: animal.id,
      heatDate: heat,
      inseminationDate: ai,
      bullOrSemenId: bullId.trim() || undefined,
      pregnancyCheck,
      pregnancyDate: pregnancyCheck === 'pending' ? undefined : pregDate,
      expectedCalvingDate: derivedExpected,
      calvingDate: calved,
    };
    if (editingBreeding) {
      updateBreeding(editingBreeding.id, payload);
    } else {
      addBreeding(payload);
    }
    setEditingBreeding(null);
    setModal(null);
  }

  function handleConfirmDelete() {
    if (!pendingDelete) return;
    switch (pendingDelete.kind) {
      case 'animal':
        if (animal) deleteAnimal(animal.id);
        setPendingDelete(null);
        router.replace('/herd');
        return;
      case 'milk':
        deleteMilkEntry(pendingDelete.id);
        break;
      case 'vaccine':
        deleteVaccination(pendingDelete.id);
        break;
      case 'health':
        deleteHealthLog(pendingDelete.id);
        break;
      case 'breeding':
        deleteBreeding(pendingDelete.id);
        break;
    }
    setPendingDelete(null);
  }

  if (!loaded) {
    return (
      <Screen>
        <AppHeader title={t('animalTitle')} showBack />
        <LoadingState message={t('loadingAnimal')} />
      </Screen>
    );
  }

  if (!animal) {
    return (
      <Screen>
        <AppHeader title={t('animalTitle')} showBack />
        <EmptyState
          icon="paw-outline"
          title={t('animalNotFound')}
          message={t('animalNotFoundMsg')}
          actionLabel={t('backToHerd')}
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
  const animalMilk = animalMilkAll.slice(0, 30);
  const animalVaccines = state.vaccinations.filter((v) => v.animalId === animal.id);
  const animalHealth = state.healthLogs.filter((h) => h.animalId === animal.id);
  const animalBreeding = state.breeding.filter((b) => b.animalId === animal.id);
  const todayMilk = animalMilkAll.filter((m) => m.date === todayKey);
  const todayTotal = todayMilk.reduce((s, r) => s + r.litres, 0);
  const nextVaccine = [...animalVaccines].sort((a, b) =>
    a.nextDueDate.localeCompare(b.nextDueDate)
  )[0];
  const latestBreeding = animalBreeding[0];
  const canObserve = canAddVeterinaryObservation(user, {
    id: animal.id,
    tagId: animal.earTag,
  });
  const pendingDryOff =
    expectedCalvingDate.trim() && isValidDateKey(expectedCalvingDate.trim())
      ? dryOffDateFromCalving(expectedCalvingDate.trim())
      : undefined;

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader
        title={animal.earTag}
        subtitle={animal.name ?? animal.breed}
        showBack
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('editProfile')}
            onPress={() => setModal('profile')}
            hitSlop={4}
            style={({ pressed }) => [styles.editBtn, pressed && styles.pressed]}>
            <Ionicons name="create-outline" size={19} color={colors.primary} />
          </Pressable>
        }
      />

      {/* Minimal animal header card */}
      <Card style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.avatar}>
            {animal.photoUri ? (
              <Image source={{ uri: animal.photoUri }} style={styles.avatarImage} />
            ) : (
              <MaterialCommunityIcons name="cow" size={30} color={colors.primary} />
            )}
          </View>
          <View style={styles.heroText}>
            <AppText variant="heading">
              {animal.name ? `${animal.name} (${animal.earTag})` : animal.earTag}
            </AppText>
            <AppText variant="small" color={colors.textSecondary}>
              {animal.species === 'cow' ? t('cow') : t('buffalo')} · {animal.breed} ·{' '}
              {animal.sex === 'female' ? t('female') : t('male')}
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
            <AppText variant="smallStrong" color={colors.primary} numberOfLines={1}>
              {todayTotal.toFixed(1)} L
            </AppText>
          </View>
          <View style={styles.metricSep} />
          <View style={styles.metric}>
            <AppText variant="caption" color={colors.textMuted}>
              {t('vaccinations')}
            </AppText>
            <AppText variant="smallStrong" numberOfLines={1}>
              {nextVaccine ? formatShortDate(nextVaccine.nextDueDate) : '—'}
            </AppText>
          </View>
          <View style={styles.metricSep} />
          <View style={styles.metric}>
            <AppText variant="caption" color={colors.textMuted}>
              {t('status')}
            </AppText>
            <AppText
              variant="smallStrong"
              numberOfLines={1}
              color={animal.status === 'attention' ? colors.high : colors.success}>
              {statusLabel(animal.status)}
            </AppText>
          </View>
        </View>
      </Card>

      <SegmentedControl
        options={[
          { value: 'overview', label: t('overview') },
          { value: 'milk', label: t('milk') },
          { value: 'health', label: t('health') },
          { value: 'breeding', label: t('breeding') },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'overview' ? (
        <View style={styles.stack}>
          {animal.notes ? (
            <Card style={styles.sectionCard}>
              <AppText variant="subheading">{t('notes')}</AppText>
              <AppText variant="small" color={colors.textSecondary}>
                {animal.notes}
              </AppText>
            </Card>
          ) : null}

          <Card style={styles.sectionCard}>
            <View style={styles.sectionRow}>
              <View style={styles.flex1}>
                <AppText variant="subheading">{t('vetObservations')}</AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {t('observationHint')}
                </AppText>
              </View>
              {canObserve ? (
                <Button
                  label={t('addObservation')}
                  icon="add"
                  size="sm"
                  onPress={() => setObserving(true)}
                />
              ) : null}
            </View>
            {observations.length === 0 ? (
              <AppText variant="small" color={colors.textSecondary}>
                {t('noObservations')}
              </AppText>
            ) : (
              observations.slice(0, 5).map((obs, idx) => (
                <View key={obs.id} style={[styles.obsRow, idx > 0 && styles.listDivider]}>
                  <View style={styles.obsHead}>
                    <AppText variant="smallStrong">{obs.veterinarianName}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {relativeTime(obs.createdAt, undefined, language)}
                    </AppText>
                  </View>
                  <AppText variant="small" color={colors.textSecondary}>
                    {obs.note}
                  </AppText>
                </View>
              ))
            )}
          </Card>

          <Card style={styles.sectionCard}>
            <View style={styles.sectionRow}>
              <View style={styles.flex1}>
                <AppText variant="subheading">{t('riskAssessments')}</AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {t('riskAssessmentsDesc')}
                </AppText>
              </View>
              <Button
                label={t('newLabel')}
                icon="add"
                size="sm"
                onPress={() =>
                  router.push({
                    pathname: '/assessment/new',
                    params: { cowId: animal.id },
                  })
                }
              />
            </View>
            {animalAssessments.length === 0 ? (
              <AppText variant="small" color={colors.textSecondary}>
                {t('noAssessmentsAnimal')}
              </AppText>
            ) : (
              <>
                {animalAssessments.slice(0, 3).map((item, idx) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={t('openRiskAssessmentLabel', {
                      category:
                        item.category === 'high'
                          ? t('riskHighLabel')
                          : item.category === 'medium'
                            ? t('riskMediumLabel')
                            : t('riskLowLabel'),
                    })}
                    onPress={() =>
                      router.push({ pathname: '/assessment/[id]', params: { id: item.id } })
                    }
                    style={[styles.assessmentRow, idx > 0 && styles.listDivider]}>
                    <View style={styles.assessmentMeta}>
                      <StatusBadge status={item.category} size="sm" />
                      <AppText variant="caption" color={colors.textMuted}>
                        {relativeTime(item.createdAt, undefined, language)}
                      </AppText>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                  </Pressable>
                ))}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/assessments')}
                  hitSlop={8}
                  style={styles.viewAll}>
                  <AppText variant="caption" color={colors.primary}>
                    {t('viewAllAssessments')} →
                  </AppText>
                </Pressable>
              </>
            )}
          </Card>

          <Card style={styles.sectionCard}>
            <AppText variant="subheading">{t('sevenDayYield')}</AppText>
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
            <AppText variant="subheading">{t('recordSummary')}</AppText>
            <View style={styles.kvRow}>
              <AppText variant="small" color={colors.textSecondary}>
                {t('nextVaccine')}
              </AppText>
              <AppText variant="smallStrong">
                {nextVaccine
                  ? `${nextVaccine.vaccine} · ${formatShortDate(nextVaccine.nextDueDate)}`
                  : t('noneScheduled')}
              </AppText>
            </View>
            <View style={styles.divider} />
            <View style={styles.kvRow}>
              <AppText variant="small" color={colors.textSecondary}>
                {t('latestMedicine')}
              </AppText>
              <AppText variant="smallStrong">
                {animalHealth[0]?.medicine ?? t('noRecentTreatment')}
              </AppText>
            </View>
            <View style={styles.divider} />
            <View style={styles.kvRow}>
              <AppText variant="small" color={colors.textSecondary}>
                {t('expectedCalving')}
              </AppText>
              <AppText variant="smallStrong">
                {latestBreeding?.expectedCalvingDate
                  ? formatShortDate(latestBreeding.expectedCalvingDate)
                  : t('notRecorded')}
              </AppText>
            </View>
            {latestBreeding?.calvingDate ? (
              <>
                <View style={styles.divider} />
                <View style={styles.kvRow}>
                  <AppText variant="small" color={colors.textSecondary}>
                    {t('calvingDate')}
                  </AppText>
                  <AppText variant="smallStrong">
                    {formatShortDate(latestBreeding.calvingDate)}
                  </AppText>
                </View>
              </>
            ) : null}
          </Card>

          <View style={styles.profileActions}>
            <Button
              label={t('editProfile')}
              icon="create-outline"
              variant="secondary"
              size="sm"
              onPress={() => setModal('profile')}
              style={styles.flex1}
            />
            <Button
              label={t('deleteAnimal')}
              icon="trash-outline"
              variant="danger"
              size="sm"
              onPress={() => setPendingDelete({ kind: 'animal' })}
              style={styles.flex1}
            />
          </View>
        </View>
      ) : null}

      {tab === 'milk' ? (
        <View style={styles.stack}>
          <Button
            label={t('logMilkSlip')}
            icon="add-circle-outline"
            onPress={() => openMilkModal()}
            fullWidth
          />
          <Card padded={false} style={styles.listCard}>
            {animalMilk.length === 0 ? (
              <AppText variant="small" color={colors.textSecondary} style={styles.emptyPad}>
                {t('noMilkAnimal')}
              </AppText>
            ) : (
              animalMilk.map((m, idx) => (
                <View key={m.id} style={[styles.itemRow, idx > 0 && styles.divider]}>
                  <View style={styles.flex1}>
                    <AppText variant="smallStrong">
                      {formatShortDate(m.date)} · {m.session === 'am' ? t('morning') : t('evening')}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {t('fat')} {m.fat.toFixed(1)}% · {t('snf')} {m.snf.toFixed(1)}%
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong" color={colors.primary}>
                    {m.litres.toFixed(1)} L
                  </AppText>
                  <RowActions
                    editLabel={t('editMilkEntry')}
                    deleteLabel={t('delete')}
                    onEdit={() => openMilkModal(m)}
                    onDelete={() => setPendingDelete({ kind: 'milk', id: m.id })}
                  />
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
                label={t('addHealth')}
                variant="secondary"
                onPress={() => openHealthModal()}
                fullWidth
              />
            </View>
            <View style={styles.col}>
              <Button label={t('addVaccine')} onPress={() => openVaccineModal()} fullWidth />
            </View>
          </View>

          <AppText variant="smallStrong" color={colors.textSecondary}>
            {t('vaccinations')}
          </AppText>
          <Card padded={false} style={styles.listCard}>
            {animalVaccines.length === 0 ? (
              <AppText variant="small" color={colors.textSecondary} style={styles.emptyPad}>
                {t('noVaccinationsAnimal')}
              </AppText>
            ) : (
              animalVaccines.map((v, idx) => (
                <View key={v.id} style={[styles.itemRow, idx > 0 && styles.divider]}>
                  <View style={styles.flex1}>
                    <AppText variant="smallStrong">{v.vaccine}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {t('lastGiven')}: {formatShortDate(v.date)}
                    </AppText>
                    <View style={styles.badgeInline}>
                      <DueBadge dateKey={v.nextDueDate} todayKey={todayKey} />
                    </View>
                  </View>
                  <View style={styles.dueBadge}>
                    <AppText variant="tiny" color={colors.warning}>
                      {t('nextDue')} {formatShortDate(v.nextDueDate)}
                    </AppText>
                  </View>
                  <RowActions
                    editLabel={t('editVaccination')}
                    deleteLabel={t('delete')}
                    onEdit={() => openVaccineModal(v)}
                    onDelete={() => setPendingDelete({ kind: 'vaccine', id: v.id })}
                  />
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
                {t('noHealthLogsAnimal')}
              </AppText>
            ) : (
              animalHealth.map((h, idx) => (
                <View key={h.id} style={[styles.itemCol, idx > 0 && styles.divider]}>
                  <View style={styles.itemHead}>
                    <AppText variant="smallStrong">{h.illness}</AppText>
                    <RowActions
                      editLabel={t('editHealthLog')}
                      deleteLabel={t('delete')}
                      onEdit={() => openHealthModal(h)}
                      onDelete={() => setPendingDelete({ kind: 'health', id: h.id })}
                    />
                  </View>
                  <AppText variant="caption" color={colors.textMuted}>
                    {formatShortDate(h.date)} · {formatRupee(h.vetFee)}
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {h.symptoms}
                  </AppText>
                  {h.photoUri ? (
                    <Image
                      source={{ uri: h.photoUri }}
                      style={styles.healthPhoto}
                      accessibilityLabel={t('photo')}
                    />
                  ) : null}
                  <AppText variant="caption" color={colors.primary}>
                    {t('medicine')}: {h.medicine}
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
            label={t('addBreedingRecord')}
            icon="add-circle-outline"
            onPress={() => openBreedingModal()}
            fullWidth
          />
          <Card padded={false} style={styles.listCard}>
            {animalBreeding.length === 0 ? (
              <AppText variant="small" color={colors.textSecondary} style={styles.emptyPad}>
                {t('noBreedingAnimal')}
              </AppText>
            ) : (
              animalBreeding.map((b, idx) => {
                const dryOff = b.expectedCalvingDate
                  ? dryOffDateFromCalving(b.expectedCalvingDate)
                  : undefined;
                return (
                  <View key={b.id} style={[styles.itemCol, idx > 0 && styles.divider]}>
                    <View style={styles.itemHead}>
                      <AppText variant="smallStrong">
                        {b.pregnancyCheck === 'positive'
                          ? t('statusPositive')
                          : b.pregnancyCheck === 'negative'
                            ? t('statusNegative')
                            : t('statusPending')}
                      </AppText>
                      <RowActions
                        editLabel={t('editBreedingEntry')}
                        deleteLabel={t('delete')}
                        onEdit={() => openBreedingModal(b)}
                        onDelete={() => setPendingDelete({ kind: 'breeding', id: b.id })}
                      />
                    </View>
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
                      <AppText variant="smallStrong">
                        {b.bullOrSemenId ?? t('naturalService')}
                      </AppText>
                    </View>
                    {b.pregnancyDate ? (
                      <View style={styles.kvRow}>
                        <AppText variant="small" color={colors.textSecondary}>
                          {t('pregnancyCheck')}
                        </AppText>
                        <AppText variant="smallStrong">
                          {formatShortDate(b.pregnancyDate)}
                        </AppText>
                      </View>
                    ) : null}
                    {b.expectedCalvingDate ? (
                      <View style={styles.kvRow}>
                        <AppText variant="small" color={colors.textSecondary}>
                          {t('expectedCalving')}
                        </AppText>
                        <View style={styles.inlineBadge}>
                          <AppText variant="smallStrong" color={colors.info}>
                            {formatShortDate(b.expectedCalvingDate)}
                          </AppText>
                          <DueBadge dateKey={b.expectedCalvingDate} todayKey={todayKey} />
                        </View>
                      </View>
                    ) : null}
                    {!b.calvingDate && dryOff ? (
                      <View style={styles.kvRow}>
                        <AppText variant="small" color={colors.textSecondary}>
                          {t('dryOffDate')}
                        </AppText>
                        <View style={styles.inlineBadge}>
                          <AppText variant="smallStrong" color={colors.warning}>
                            {formatShortDate(dryOff)}
                          </AppText>
                          <DueBadge dateKey={dryOff} todayKey={todayKey} />
                        </View>
                      </View>
                    ) : null}
                    {b.calvingDate ? (
                      <View style={styles.kvRow}>
                        <AppText variant="small" color={colors.textSecondary}>
                          {t('calving')}
                        </AppText>
                        <AppText variant="smallStrong" color={colors.success}>
                          {formatShortDate(b.calvingDate)}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
          </Card>
        </View>
      ) : null}

      {/* Modals */}
      <EntryModal
        visible={modal === 'milk'}
        title={editingMilk ? t('editMilkEntry') : t('logMilkSlip')}
        subtitle={animal.earTag}
        onClose={() => setModal(null)}>
        {formError ? (
          <AppText variant="small" color={colors.danger}>
            {formError}
          </AppText>
        ) : null}
        <TextField label={t('dateLabel')} value={milkDate} onChangeText={setMilkDate} required />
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
        <Button
          label={editingMilk ? t('saveChanges') : t('saveMilk')}
          onPress={saveMilk}
          fullWidth
        />
      </EntryModal>

      <EntryModal
        visible={modal === 'vaccine'}
        title={editingVaccine ? t('editVaccination') : t('addVaccinationTitle')}
        subtitle={animal.earTag}
        onClose={() => setModal(null)}>
        {formError ? (
          <AppText variant="small" color={colors.danger}>
            {formError}
          </AppText>
        ) : null}
        <TextField label={t('vaccineName')} value={vaccineName} onChangeText={setVaccineName} required />
        <TextField label={t('dateLabel')} value={vaccineDate} onChangeText={setVaccineDate} required />
        <TextField label={t('nextDueDate')} value={nextDue} onChangeText={setNextDue} required />
        <Button
          label={editingVaccine ? t('saveChanges') : t('saveVaccination')}
          onPress={saveVaccine}
          fullWidth
        />
      </EntryModal>

      <EntryModal
        visible={modal === 'health'}
        title={editingHealth ? t('editHealthLog') : t('addHealthLogTitle')}
        subtitle={animal.earTag}
        onClose={closeHealthModal}>
        {formError ? (
          <AppText variant="small" color={colors.danger}>
            {formError}
          </AppText>
        ) : null}
        <PhotoPicker value={healthPhoto} onChange={handleHealthPhotoChange} label={t('photo')} />
        <TextField label={t('dateLabel')} value={healthDate} onChangeText={setHealthDate} required />
        <TextField label={t('symptoms')} value={symptoms} onChangeText={setSymptoms} required />
        <TextField label={t('illnessFinding')} value={illness} onChangeText={setIllness} />
        <TextField label={t('medicine')} value={medicine} onChangeText={setMedicine} />
        <TextField label={t('vetFee')} value={vetFee} onChangeText={setVetFee} keyboardType="decimal-pad" />
        <TextField
          label={t('behaviorChangeOptional')}
          value={behaviorChange}
          onChangeText={setBehaviorChange}
        />
        <Button
          label={editingHealth ? t('saveChanges') : t('saveHealthLog')}
          onPress={saveHealth}
          fullWidth
        />
      </EntryModal>

      <EntryModal
        visible={modal === 'breeding'}
        title={editingBreeding ? t('editBreedingEntry') : t('addBreedingTitle')}
        subtitle={animal.earTag}
        onClose={() => setModal(null)}>
        {formError ? (
          <AppText variant="small" color={colors.danger}>
            {formError}
          </AppText>
        ) : null}
        <TextField label={t('heatDateField')} value={heatDate} onChangeText={setHeatDate} required />
        <TextField
          label={t('aiDateField')}
          value={aiDate}
          onChangeText={handleAiDateChange}
          hint={t('autoCalvingHint')}
        />
        <TextField label={t('bullSemen')} value={bullId} onChangeText={setBullId} placeholder="HF-X-9012" />
        <AppText variant="smallStrong">{t('pregnancyStatus')}</AppText>
        <View style={styles.twoCol}>
          {(
            [
              { id: 'pending', label: t('statusPending') },
              { id: 'positive', label: t('statusPositive') },
              { id: 'negative', label: t('statusNegative') },
            ] as const
          ).map((opt) => (
            <Pressable
              key={opt.id}
              accessibilityRole="button"
              accessibilityState={{ selected: pregnancyCheck === opt.id }}
              onPress={() => {
                setPregnancyCheck(opt.id);
                if (opt.id === 'positive' && !expectedCalvingDate.trim()) {
                  const derived = expectedCalvingFromAi(aiDate.trim());
                  if (derived) setExpectedCalvingDate(derived);
                }
              }}
              style={[styles.toggleBtn, pregnancyCheck === opt.id && styles.toggleActive]}>
              <AppText
                variant="caption"
                color={pregnancyCheck === opt.id ? colors.textInverse : colors.text}>
                {opt.label}
              </AppText>
            </Pressable>
          ))}
        </View>
        {pregnancyCheck !== 'pending' ? (
          <TextField
            label={t('pregnancyDate')}
            value={pregnancyDate}
            onChangeText={setPregnancyDate}
            placeholder={offsetDateKey(0)}
          />
        ) : null}
        <TextField
          label={t('expectedCalvingField')}
          value={expectedCalvingDate}
          onChangeText={setExpectedCalvingDate}
          placeholder={offsetDateKey(283)}
          hint={t('autoCalvingHint')}
        />
        {pendingDryOff ? (
          <AppText variant="small" color={colors.info}>
            {t('dryOffCalculated')}: {formatShortDate(pendingDryOff)} · {t('dryOffHint')}
          </AppText>
        ) : null}
        <TextField
          label={t('calvingDate')}
          value={calvingDate}
          onChangeText={setCalvingDate}
          placeholder={t('optional')}
        />
        <Button
          label={editingBreeding ? t('saveChanges') : t('saveBreedingEntry')}
          onPress={saveBreeding}
          fullWidth
        />
      </EntryModal>

      <AnimalFormModal
        visible={modal === 'profile'}
        animal={animal}
        onClose={() => setModal(null)}
      />

      {observing ? (
        <AddObservationModal
          cowId={animal.id}
          cowLabel={`${animal.earTag}${animal.name ? ` · ${animal.name}` : ''}`}
          onClose={() => setObserving(false)}
        />
      ) : null}

      <ConfirmDialog
        visible={pendingDelete !== null}
        title={
          pendingDelete?.kind === 'animal' ? t('deleteAnimalTitle') : t('deleteRecordTitle')
        }
        message={
          pendingDelete?.kind === 'animal' ? t('deleteAnimalMessage') : t('deleteRecordMessage')
        }
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.huge,
    gap: spacing.md,
  },
  editBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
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
    overflow: 'hidden',
  },
  avatarImage: {
    width: 56,
    height: 56,
  },
  healthPhoto: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    marginTop: spacing.xs,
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
  stack: {
    gap: spacing.md,
  },
  sectionCard: {
    gap: spacing.md,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  obsRow: {
    gap: 3,
    paddingVertical: spacing.xs,
  },
  obsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  assessmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  assessmentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  listDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  viewAll: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
    paddingTop: spacing.xs,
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
    gap: spacing.sm,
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
  badgeInline: {
    flexDirection: 'row',
    marginTop: 3,
  },
  inlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  flex1: {
    flex: 1,
  },
  emptyPad: {
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
  profileActions: {
    flexDirection: 'row',
    gap: spacing.sm,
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
    minHeight: 44,
    justifyContent: 'center',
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
  pressed: {
    opacity: 0.76,
  },
});
