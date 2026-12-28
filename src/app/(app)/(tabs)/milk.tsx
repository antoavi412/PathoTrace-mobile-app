import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CashFlowCompareChart, QualityDualChart } from '@/components/charts/farm-charts';
import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EntryModal } from '@/components/ui/entry-modal';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import {
  buildQualitySeries,
  formatRupee,
  formatShortDate,
  offsetDateKey,
} from '@/services/farm-data';

type MilkTab = 'log' | 'payments';

export default function MilkScreen() {
  const { state, addMilkEntry, addPayment } = useFarmData();
  const { t } = useLanguage();

  const [tab, setTab] = useState<MilkTab>('log');
  const [modal, setModal] = useState<null | 'milk' | 'payment'>(null);

  // Log Milk Slip
  const [session, setSession] = useState<'am' | 'pm'>('am');
  const [litres, setLitres] = useState('');
  const [fat, setFat] = useState('4.4');
  const [snf, setSnf] = useState('8.6');

  // Record Payment
  const [payLitres, setPayLitres] = useState('');
  const [ratePerLitre, setRatePerLitre] = useState('46');
  const [source, setSource] = useState<'slip' | 'passbook' | 'sms'>('slip');

  const todayKey = offsetDateKey(0);
  const qualitySeries = useMemo(() => buildQualitySeries(state.milkEntries, 7), [state.milkEntries]);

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

  function saveMilk() {
    const val = parseFloat(litres);
    if (!Number.isFinite(val) || val <= 0) return;
    addMilkEntry({
      date: todayKey,
      session,
      litres: val,
      fat: parseFloat(fat) || 4.4,
      snf: parseFloat(snf) || 8.6,
    });
    setLitres('');
    setModal(null);
  }

  function savePayment() {
    const l = parseFloat(payLitres);
    const rate = parseFloat(ratePerLitre);
    if (!Number.isFinite(l) || l <= 0 || !Number.isFinite(rate) || rate <= 0) return;
    addPayment({
      date: todayKey,
      periodLabel: 'Dairy collection slip',
      litres: l,
      ratePerLitre: rate,
      amount: Math.round(l * rate),
      source,
    });
    setPayLitres('');
    setModal(null);
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader
        title={t('tabMilk')}
        subtitle="Daily slips, quality & payments"
        right={<ProfileAvatarButton size={38} />}
      />

      {/* Segmented toggle */}
      <View style={styles.segment}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setTab('log')}
          style={[styles.segBtn, tab === 'log' && styles.segActive]}>
          <AppText
            variant="smallStrong"
            color={tab === 'log' ? colors.textInverse : colors.textSecondary}>
            {t('milkLog')}
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setTab('payments')}
          style={[styles.segBtn, tab === 'payments' && styles.segActive]}>
          <AppText
            variant="smallStrong"
            color={tab === 'payments' ? colors.textInverse : colors.textSecondary}>
            {t('payments')}
          </AppText>
        </Pressable>
      </View>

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
            <Card style={styles.kpiCard}>
              <AppText variant="caption" color={colors.textMuted}>
                Avg Fat / SNF
              </AppText>
              <AppText variant="subheading">
                {avgFat.toFixed(1)} / {avgSnf.toFixed(1)}
              </AppText>
            </Card>
          </View>

          <Card style={styles.card}>
            <AppText variant="subheading">{t('qualityTrend')}</AppText>
            <QualityDualChart data={qualitySeries} />
          </Card>

          <Button
            label={t('logMilkSlip')}
            icon="add-circle-outline"
            onPress={() => setModal('milk')}
            fullWidth
          />

          <View style={styles.section}>
            <AppText variant="smallStrong" color={colors.textSecondary}>
              Recent entries
            </AppText>
            <Card padded={false} style={styles.listCard}>
              {[...state.milkEntries]
                .sort((a, b) => {
                  const byDate = b.date.localeCompare(a.date);
                  if (byDate !== 0) return byDate;
                  return b.session.localeCompare(a.session);
                })
                .slice(0, 12)
                .map((entry, idx) => (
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
                      Fat {entry.fat.toFixed(1)}% · SNF {entry.snf.toFixed(1)}%
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong" color={colors.primary}>
                    {entry.litres.toFixed(1)} L
                  </AppText>
                </View>
              ))}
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
            onPress={() => setModal('payment')}
            fullWidth
          />

          <View style={styles.section}>
            <AppText variant="smallStrong" color={colors.textSecondary}>
              Payment ledger
            </AppText>
            <Card padded={false} style={styles.listCard}>
              {state.payments.map((p, idx) => (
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
                </View>
              ))}
            </Card>
          </View>
        </>
      )}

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
        <Button label="Save milk slip" onPress={saveMilk} fullWidth />
      </EntryModal>

      <EntryModal
        visible={modal === 'payment'}
        title={t('recordPayment')}
        onClose={() => setModal(null)}>
        <TextField
          label="Total litres"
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
        <Button label="Save payment" onPress={savePayment} fullWidth />
      </EntryModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    padding: 3,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  segActive: {
    backgroundColor: colors.primary,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  kpiCard: {
    flex: 1,
    gap: 2,
    padding: spacing.md,
  },
  card: {
    gap: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  listCard: {
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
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
