import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CashFlowCompareChart, QualityDualChart } from '@/components/charts/farm-charts';
import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EntryModal } from '@/components/ui/entry-modal';
import { FilterChips } from '@/components/ui/filter-chips';
import { MonthSwitcher } from '@/components/ui/month-switcher';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { RowActions } from '@/components/ui/row-actions';
import { Screen } from '@/components/ui/screen';
import { SearchBar } from '@/components/ui/search-bar';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import {
  buildQualitySeries,
  currentMonthKey,
  formatRupee,
  formatShortDate,
  isValidDateKey,
  monthKeyOf,
  offsetDateKey,
} from '@/services/farm-data';
import type { MilkEntry, PaymentEntry } from '@/types/farm';

type MilkTab = 'log' | 'payments';
type SessionFilter = 'all' | 'am' | 'pm';

export default function MilkScreen() {
  const {
    state,
    addMilkEntry,
    updateMilkEntry,
    deleteMilkEntry,
    addPayment,
    updatePayment,
    deletePayment,
  } = useFarmData();
  const { t } = useLanguage();

  const [tab, setTab] = useState<MilkTab>('log');
  const [modal, setModal] = useState<null | 'milk' | 'payment'>(null);
  const [editingMilk, setEditingMilk] = useState<MilkEntry | null>(null);
  const [editingPayment, setEditingPayment] = useState<PaymentEntry | null>(null);
  const [deletingMilk, setDeletingMilk] = useState<MilkEntry | null>(null);
  const [deletingPayment, setDeletingPayment] = useState<PaymentEntry | null>(null);

  const [monthFilter, setMonthFilter] = useState<string | null>(currentMonthKey());
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('all');
  const [milkSearch, setMilkSearch] = useState('');
  const [paymentSearch, setPaymentSearch] = useState('');

  // Log Milk Slip
  const [milkAnimalId, setMilkAnimalId] = useState<string>('');
  const [milkDate, setMilkDate] = useState(offsetDateKey(0));
  const [session, setSession] = useState<'am' | 'pm'>('am');
  const [litres, setLitres] = useState('');
  const [fat, setFat] = useState('4.4');
  const [snf, setSnf] = useState('8.6');
  const [milkError, setMilkError] = useState<string | null>(null);

  // Record Payment
  const [payDate, setPayDate] = useState(offsetDateKey(0));
  const [payLitres, setPayLitres] = useState('');
  const [ratePerLitre, setRatePerLitre] = useState('46');
  const [periodLabel, setPeriodLabel] = useState(t('dairyCollectionSlip'));
  const [source, setSource] = useState<'slip' | 'passbook' | 'sms'>('slip');
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const todayKey = offsetDateKey(0);
  const qualitySeries = useMemo(() => buildQualitySeries(state.milkEntries, 7), [state.milkEntries]);
  const animalMap = useMemo(
    () => new Map(state.animals.map((animal) => [animal.id, animal])),
    [state.animals]
  );

  const lastMilking = useMemo(() => {
    const list = state.milkEntries.filter((m) => (milkAnimalId ? m.animalId === milkAnimalId : true));
    return [...list].sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        b.session.localeCompare(a.session) ||
        b.createdAt.localeCompare(a.createdAt)
    )[0];
  }, [state.milkEntries, milkAnimalId]);

  const filteredMilk = useMemo(() => {
    const q = milkSearch.trim().toLowerCase();
    return [...state.milkEntries]
      .filter((entry) => {
        if (monthFilter && monthKeyOf(entry.date) !== monthFilter) return false;
        if (sessionFilter !== 'all' && entry.session !== sessionFilter) return false;
        if (!q) return true;
        const animal = entry.animalId ? animalMap.get(entry.animalId) : undefined;
        const label = [
          animal?.earTag,
          animal?.name,
          entry.date,
          entry.session === 'am' ? t('morning') : t('evening'),
          entry.litres.toString(),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return label.includes(q);
      })
      .sort((a, b) => {
        const byDate = b.date.localeCompare(a.date);
        if (byDate !== 0) return byDate;
        return b.session.localeCompare(a.session);
      });
  }, [state.milkEntries, monthFilter, sessionFilter, milkSearch, animalMap, t]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return [...state.payments]
      .filter((entry) => {
        if (monthFilter && monthKeyOf(entry.date) !== monthFilter) return false;
        if (!q) return true;
        return `${entry.date} ${entry.periodLabel} ${entry.source} ${entry.litres} ${entry.amount}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.payments, monthFilter, paymentSearch]);

  const filteredMilkTotals = useMemo(() => {
    const list = state.milkEntries.filter(
      (entry) =>
        (!monthFilter || monthKeyOf(entry.date) === monthFilter) &&
        (sessionFilter === 'all' || entry.session === sessionFilter)
    );
    return list.reduce((sum, entry) => sum + entry.litres, 0);
  }, [state.milkEntries, monthFilter, sessionFilter]);

  const todayRows = state.milkEntries.filter((m) => m.date === todayKey);
  const amTotal = todayRows.filter((m) => m.session === 'am').reduce((s, r) => s + r.litres, 0);
  const pmTotal = todayRows.filter((m) => m.session === 'pm').reduce((s, r) => s + r.litres, 0);
  const avgFat =
    todayRows.length > 0 ? todayRows.reduce((s, r) => s + r.fat, 0) / todayRows.length : 0;
  const avgSnf =
    todayRows.length > 0 ? todayRows.reduce((s, r) => s + r.snf, 0) / todayRows.length : 0;

  const totalIncome = state.payments.reduce((s, p) => s + p.amount, 0);
  const totalFeed = state.feeds.reduce((s, f) => s + f.cost, 0);
  const totalVet = state.healthLogs.reduce((s, h) => s + h.vetFee, 0);

  function openAddMilk() {
    setEditingMilk(null);
    setMilkAnimalId('');
    setMilkDate(todayKey);
    setSession(tab === 'log' ? 'am' : 'am');
    setLitres('');
    setFat('4.4');
    setSnf('8.6');
    setMilkError(null);
    setModal('milk');
  }

  function openEditMilk(entry: MilkEntry) {
    setEditingMilk(entry);
    setMilkAnimalId(entry.animalId ?? '');
    setMilkDate(entry.date);
    setSession(entry.session);
    setLitres(String(entry.litres));
    setFat(String(entry.fat));
    setSnf(String(entry.snf));
    setMilkError(null);
    setModal('milk');
  }

  function openAddPayment() {
    setEditingPayment(null);
    setPayDate(todayKey);
    setPayLitres('');
    setRatePerLitre('46');
    setPeriodLabel(t('paymentPeriodDefault'));
    setSource('slip');
    setPaymentError(null);
    setModal('payment');
  }

  function openEditPayment(payment: PaymentEntry) {
    setEditingPayment(payment);
    setPayDate(payment.date);
    setPayLitres(String(payment.litres));
    setRatePerLitre(String(payment.ratePerLitre));
    setPeriodLabel(payment.periodLabel);
    setSource(payment.source);
    setPaymentError(null);
    setModal('payment');
  }

  function useLastMilking() {
    if (!lastMilking) return;
    setSession(lastMilking.session);
    setLitres(String(lastMilking.litres));
    setFat(String(lastMilking.fat));
    setSnf(String(lastMilking.snf));
    setMilkError(null);
  }

  function saveMilk() {
    const val = parseFloat(litres);
    if (!isValidDateKey(milkDate.trim())) {
      setMilkError(t('dateInvalid'));
      return;
    }
    if (!Number.isFinite(val) || val <= 0) {
      setMilkError(t('litresRequired'));
      return;
    }
    const payload = {
      animalId: milkAnimalId || undefined,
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
    setModal(null);
  }

  function savePayment() {
    const l = parseFloat(payLitres);
    const rate = parseFloat(ratePerLitre);
    if (!isValidDateKey(payDate.trim())) {
      setPaymentError(t('dateInvalid'));
      return;
    }
    if (!Number.isFinite(l) || l <= 0 || !Number.isFinite(rate) || rate <= 0) {
      setPaymentError(t('litresRequired'));
      return;
    }
    const payload = {
      date: payDate.trim(),
      periodLabel: periodLabel.trim() || t('paymentPeriodDefault'),
      litres: l,
      ratePerLitre: rate,
      amount: Math.round(l * rate),
      source,
    };
    if (editingPayment) {
      updatePayment(editingPayment.id, payload);
    } else {
      addPayment(payload);
    }
    setPayLitres('');
    setModal(null);
  }

  function animalLabel(animalId?: string): string {
    if (!animalId) return t('wholeFarm');
    const animal = animalMap.get(animalId);
    if (!animal) return t('wholeFarm');
    return animal.name ? `${animal.earTag} · ${animal.name}` : animal.earTag;
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader
        title={t('tabMilk')}
        subtitle={t('milkSubtitle')}
        right={<ProfileAvatarButton size={38} />}
      />

      <SegmentedControl
        options={[
          { value: 'log', label: t('milkLog') },
          { value: 'payments', label: t('payments') },
        ]}
        value={tab}
        onChange={setTab}
      />

      <MonthSwitcher value={monthFilter} onChange={setMonthFilter} />

      {tab === 'log' ? (
        <>
          <View style={styles.kpiRow}>
            <Card style={styles.kpiCard}>
              <AppText variant="caption" color={colors.textMuted}>
                {t('morning')}
              </AppText>
              <AppText variant="heading" color={colors.primary}>
                {amTotal.toFixed(1)} L
              </AppText>
            </Card>
            <Card style={styles.kpiCard}>
              <AppText variant="caption" color={colors.textMuted}>
                {t('evening')}
              </AppText>
              <AppText variant="heading" color={colors.accent}>
                {pmTotal.toFixed(1)} L
              </AppText>
            </Card>
          </View>

          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <AppText variant="subheading">{t('qualityTrend')}</AppText>
              <View style={styles.qualityPill}>
                <AppText variant="tiny" color={colors.textSecondary}>
                  {t('avgFatSnf')} ·{' '}
                  {todayRows.length > 0
                    ? `${avgFat.toFixed(1)} / ${avgSnf.toFixed(1)}`
                    : '—'}
                </AppText>
              </View>
            </View>
            <QualityDualChart data={qualitySeries} />
          </Card>

          <Button
            label={t('logMilkSlip')}
            icon="add-circle-outline"
            onPress={openAddMilk}
            fullWidth
          />

          <View style={styles.section}>
            <View style={styles.listHead}>
              <AppText variant="smallStrong" color={colors.textSecondary}>
                {t('recentEntries')}
              </AppText>
              <AppText variant="caption" color={colors.primary}>
                {filteredMilkTotals.toFixed(1)} L · {filteredMilk.length} {t('entries')}
              </AppText>
            </View>
            <SearchBar
              value={milkSearch}
              onChangeText={setMilkSearch}
              placeholder={t('searchMilk')}
              accessibilityLabel={t('searchMilk')}
            />
            <FilterChips
              options={[
                { value: 'all', label: t('sessionAll') },
                { value: 'am', label: t('morning') },
                { value: 'pm', label: t('evening') },
              ]}
              value={sessionFilter}
              onChange={(value) => setSessionFilter(value as SessionFilter)}
              accessibilityLabel={t('filterSession')}
            />
            <Card padded={false} style={styles.listCard}>
              {filteredMilk.length === 0 ? (
                <View style={styles.emptyRow}>
                  <Ionicons name="water-outline" size={18} color={colors.textMuted} />
                  <AppText variant="small" color={colors.textSecondary} style={styles.flex1}>
                    {state.milkEntries.length === 0 ? t('noMilkEntries') : t('noMatchingEntries')}
                  </AppText>
                </View>
              ) : (
                filteredMilk.map((entry, idx) => (
                  <View key={entry.id} style={[styles.row, idx > 0 && styles.divider]}>
                    <View style={styles.rowIcon}>
                      <Ionicons
                        name={entry.session === 'am' ? 'sunny-outline' : 'moon-outline'}
                        size={16}
                        color={colors.primary}
                      />
                    </View>
                    <View style={styles.flex1}>
                      <AppText variant="smallStrong">
                        {formatShortDate(entry.date)} ·{' '}
                        {entry.session === 'am' ? t('morning') : t('evening')}
                      </AppText>
                      <AppText variant="caption" color={colors.textMuted}>
                        {animalLabel(entry.animalId)} · {t('fat')} {entry.fat.toFixed(1)}% ·{' '}
                        {t('snf')} {entry.snf.toFixed(1)}%
                      </AppText>
                    </View>
                    <AppText variant="bodyStrong" color={colors.primary}>
                      {entry.litres.toFixed(1)} L
                    </AppText>
                    <RowActions
                      editLabel={t('editMilkEntry')}
                      deleteLabel={t('delete')}
                      onEdit={() => openEditMilk(entry)}
                      onDelete={() => setDeletingMilk(entry)}
                    />
                  </View>
                ))
              )}
            </Card>
          </View>
        </>
      ) : (
        <>
          <Card style={styles.card}>
            <AppText variant="subheading">{t('cashFlow')}</AppText>
            <CashFlowCompareChart
              income={totalIncome}
              feedCost={totalFeed}
              vetCost={totalVet}
              netLabel={t('netProfit')}
            />
          </Card>

          <Button
            label={t('recordPayment')}
            icon="cash-outline"
            onPress={openAddPayment}
            fullWidth
          />

          <View style={styles.section}>
            <AppText variant="smallStrong" color={colors.textSecondary}>
              {t('paymentLedger')}
            </AppText>
            <SearchBar
              value={paymentSearch}
              onChangeText={setPaymentSearch}
              placeholder={t('searchPayments')}
              accessibilityLabel={t('searchPayments')}
            />
            <Card padded={false} style={styles.listCard}>
              {filteredPayments.length === 0 ? (
                <View style={styles.emptyRow}>
                  <Ionicons name="receipt-outline" size={18} color={colors.textMuted} />
                  <AppText variant="small" color={colors.textSecondary} style={styles.flex1}>
                    {state.payments.length === 0 ? t('noPayments') : t('noMatchingEntries')}
                  </AppText>
                </View>
              ) : (
                filteredPayments.map((p, idx) => (
                  <View key={p.id} style={[styles.row, idx > 0 && styles.divider]}>
                    <View style={styles.rowIcon}>
                      <Ionicons name="receipt-outline" size={16} color={colors.primary} />
                    </View>
                    <View style={styles.flex1}>
                      <AppText variant="smallStrong">{p.periodLabel}</AppText>
                      <AppText variant="caption" color={colors.textMuted}>
                        {formatShortDate(p.date)} · {p.litres} L × {formatRupee(p.ratePerLitre)} ·{' '}
                        {p.source.toUpperCase()}
                      </AppText>
                    </View>
                    <AppText variant="bodyStrong" color={colors.success}>
                      {formatRupee(p.amount)}
                    </AppText>
                    <RowActions
                      editLabel={t('editPayment')}
                      deleteLabel={t('delete')}
                      onEdit={() => openEditPayment(p)}
                      onDelete={() => setDeletingPayment(p)}
                    />
                  </View>
                ))
              )}
            </Card>
          </View>
        </>
      )}

      <EntryModal
        visible={modal === 'milk'}
        title={editingMilk ? t('editMilkEntry') : t('logMilkSlip')}
        onClose={() => setModal(null)}>
        {milkError ? (
          <AppText variant="small" color={colors.danger}>
            {milkError}
          </AppText>
        ) : null}
        <AppText variant="smallStrong">{t('animal')}</AppText>
        <View style={styles.animalPickRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: milkAnimalId === '' }}
            onPress={() => setMilkAnimalId('')}
            style={[styles.animalPill, milkAnimalId === '' && styles.toggleActive]}>
            <AppText
              variant="caption"
              color={milkAnimalId === '' ? colors.textInverse : colors.text}>
              {t('wholeFarm')}
            </AppText>
          </Pressable>
          {state.animals.map((animal) => {
            const selected = milkAnimalId === animal.id;
            return (
              <Pressable
                key={animal.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setMilkAnimalId(animal.id)}
                style={[styles.animalPill, selected && styles.toggleActive]}>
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
        <View style={styles.lastMilkRow}>
          <Button
            label={t('useLastMilking')}
            icon="time-outline"
            size="sm"
            variant="secondary"
            disabled={!lastMilking}
            onPress={useLastMilking}
          />
          <AppText variant="caption" color={colors.textMuted} style={styles.flex1}>
            {lastMilking
              ? `${t('lastMilking')}: ${lastMilking.litres} L · ${
                  lastMilking.session === 'am' ? t('morning') : t('evening')
                } · ${formatShortDate(lastMilking.date)}`
              : t('noLastMilking')}
          </AppText>
        </View>
        <TextField
          label={t('dateLabel')}
          value={milkDate}
          onChangeText={setMilkDate}
          placeholder={todayKey}
          required
        />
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
          label={editingMilk ? t('saveChanges') : t('saveMilkSlip')}
          onPress={saveMilk}
          fullWidth
        />
      </EntryModal>

      <EntryModal
        visible={modal === 'payment'}
        title={editingPayment ? t('editPayment') : t('recordPayment')}
        onClose={() => setModal(null)}>
        {paymentError ? (
          <AppText variant="small" color={colors.danger}>
            {paymentError}
          </AppText>
        ) : null}
        <TextField
          label={t('dateLabel')}
          value={payDate}
          onChangeText={setPayDate}
          placeholder={todayKey}
          required
        />
        <TextField
          label={t('periodLabel')}
          value={periodLabel}
          onChangeText={setPeriodLabel}
          placeholder={t('paymentPeriodDefault')}
        />
        <TextField
          label={t('totalLitres')}
          value={payLitres}
          onChangeText={setPayLitres}
          placeholder="380"
          keyboardType="decimal-pad"
          required
        />
        <TextField
          label={t('ratePerLitre')}
          value={ratePerLitre}
          onChangeText={setRatePerLitre}
          keyboardType="decimal-pad"
          required
        />
        <View style={styles.twoCol}>
          {(['slip', 'passbook', 'sms'] as const).map((src) => (
            <Pressable
              key={src}
              onPress={() => setSource(src)}
              style={[styles.toggleBtn, source === src && styles.toggleActive]}>
              <AppText variant="caption" color={source === src ? colors.textInverse : colors.text}>
                {src.toUpperCase()}
              </AppText>
            </Pressable>
          ))}
        </View>
        <Button
          label={editingPayment ? t('saveChanges') : t('savePayment')}
          onPress={savePayment}
          fullWidth
        />
      </EntryModal>

      <ConfirmDialog
        visible={deletingMilk !== null}
        title={t('deleteRecordTitle')}
        message={t('deleteRecordMessage')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setDeletingMilk(null)}
        onConfirm={() => {
          if (deletingMilk) deleteMilkEntry(deletingMilk.id);
          setDeletingMilk(null);
        }}
      />

      <ConfirmDialog
        visible={deletingPayment !== null}
        title={t('deleteRecordTitle')}
        message={t('deleteRecordMessage')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setDeletingPayment(null)}
        onConfirm={() => {
          if (deletingPayment) deletePayment(deletingPayment.id);
          setDeletingPayment(null);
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
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  kpiCard: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
  },
  card: {
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  qualityPill: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  section: {
    gap: spacing.sm,
  },
  listHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  listCard: {
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  flex1: {
    flex: 1,
    gap: 2,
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
  animalPickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  animalPill: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  lastMilkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
