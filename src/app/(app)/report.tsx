import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MonthSwitcher } from '@/components/ui/month-switcher';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/auth-context';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import { copyToClipboard, shareHtmlAsPdf, shareTextFile } from '@/services/export';
import { currentMonthKey, formatRupee } from '@/services/farm-data';
import {
  buildMonthlyReport,
  buildMonthlyReportCsv,
  buildMonthlyReportHtml,
} from '@/services/farm-report';

export default function ReportScreen() {
  const { user } = useAuth();
  const { state } = useFarmData();
  const { t, language } = useLanguage();
  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [busy, setBusy] = useState<null | 'csv' | 'pdf' | 'copy'>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(
    null
  );

  const report = useMemo(
    () => buildMonthlyReport(state, monthKey, language),
    [state, monthKey, language]
  );

  async function handleShareCsv() {
    setMessage(null);
    setBusy('csv');
    try {
      const csv = buildMonthlyReportCsv(state, report, language);
      await shareTextFile(
        `pathotrace-report-${monthKey}.csv`,
        csv,
        'text/csv',
        `${t('monthlyReportTitle')} · ${report.monthLabel}`
      );
    } catch {
      setMessage({ tone: 'danger', text: t('reportExportError') });
    } finally {
      setBusy(null);
    }
  }

  async function handleCopyCsv() {
    setMessage(null);
    setBusy('copy');
    try {
      const csv = buildMonthlyReportCsv(state, report, language);
      await copyToClipboard(csv);
      setMessage({ tone: 'success', text: t('csvCopied') });
    } catch {
      setMessage({ tone: 'danger', text: t('reportExportError') });
    } finally {
      setBusy(null);
    }
  }

  async function handleSharePdf() {
    setMessage(null);
    setBusy('pdf');
    try {
      const html = buildMonthlyReportHtml(state, report, user?.name, language);
      await shareHtmlAsPdf(
        html,
        `pathotrace-report-${monthKey}.pdf`,
        `${t('monthlyReportTitle')} · ${report.monthLabel}`
      );
    } catch {
      setMessage({ tone: 'danger', text: t('reportExportError') });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader title={t('monthlyReportTitle')} subtitle={t('reportSubtitle')} showBack />

      <MonthSwitcher value={monthKey} onChange={(next) => setMonthKey(next ?? currentMonthKey())} allowAll={false} />

      {message ? <NoticeBanner message={message.text} tone={message.tone} /> : null}

      <View style={styles.kpiRow}>
        <Card style={styles.kpiCard}>
          <AppText variant="caption" color={colors.textMuted}>
            {t('reportMilkTotal')}
          </AppText>
          <AppText variant="heading" color={colors.primary}>
            {report.milkLitres.toFixed(1)} L
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {t('reportMorningEvening')}: {report.morningLitres.toFixed(1)} /{' '}
            {report.eveningLitres.toFixed(1)}
          </AppText>
        </Card>
        <Card style={styles.kpiCard}>
          <AppText variant="caption" color={colors.textMuted}>
            {t('reportAvgQuality')}
          </AppText>
          <AppText variant="heading">
            {report.avgFat.toFixed(1)} / {report.avgSnf.toFixed(1)}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {report.milkEntryCount} {t('entries')}
          </AppText>
        </Card>
      </View>

      <View style={styles.kpiRow}>
        <Card style={styles.kpiCard}>
          <AppText variant="caption" color={colors.textMuted}>
            {t('reportIncome')}
          </AppText>
          <AppText variant="heading" color={colors.success}>
            {formatRupee(report.incomeTotal)}
          </AppText>
        </Card>
        <Card style={styles.kpiCard}>
          <AppText variant="caption" color={colors.textMuted}>
            {t('reportNetProfit')}
          </AppText>
          <AppText
            variant="heading"
            color={report.netProfit >= 0 ? colors.success : colors.danger}>
            {formatRupee(report.netProfit)}
          </AppText>
        </Card>
      </View>

      <Card style={styles.card}>
        <AppText variant="subheading">{t('reportIncome')}</AppText>
        <View style={styles.kvRow}>
          <AppText variant="small" color={colors.textSecondary}>
            {t('reportFeedCost')}
          </AppText>
          <AppText variant="smallStrong">{formatRupee(report.feedCost)}</AppText>
        </View>
        <View style={styles.divider} />
        <View style={styles.kvRow}>
          <AppText variant="small" color={colors.textSecondary}>
            {t('reportVetCost')}
          </AppText>
          <AppText variant="smallStrong">{formatRupee(report.vetCost)}</AppText>
        </View>
        <View style={styles.divider} />
        <View style={styles.kvRow}>
          <AppText variant="small" color={colors.textSecondary}>
            {t('reportTrade')}
          </AppText>
          <AppText variant="smallStrong">
            {formatRupee(report.tradeBuyCost)} / {formatRupee(report.tradeSellIncome)}
          </AppText>
        </View>
      </Card>

      <Card style={styles.card}>
        <AppText variant="subheading">{t('reportTopAnimals')}</AppText>
        {report.topAnimals.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('reportNoMilk')}
          </AppText>
        ) : (
          report.topAnimals.map((row, idx) => (
            <View key={`${row.animalId ?? 'farm'}-${idx}`}>
              {idx > 0 ? <View style={styles.divider} /> : null}
              <View style={styles.animalRow}>
                <View style={styles.flex1}>
                  <AppText variant="smallStrong">{row.label}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {row.sessions} {t('entries')}
                  </AppText>
                </View>
                <AppText variant="bodyStrong" color={colors.primary}>
                  {row.litres.toFixed(1)} L
                </AppText>
              </View>
            </View>
          ))
        )}
      </Card>

      <Card style={styles.card}>
        <AppText variant="subheading">{t('reportActivity')}</AppText>
        <View style={styles.activityGrid}>
          {[
            { label: t('reportFeeds'), value: report.counts.feeds },
            { label: t('reportPayments'), value: report.counts.payments },
            { label: t('reportVaccinations'), value: report.counts.vaccinations },
            { label: t('reportHealthLogs'), value: report.counts.healthLogs },
            { label: t('reportBreeding'), value: report.counts.breeding },
            { label: t('reportAssessments'), value: report.counts.assessments },
          ].map((item) => (
            <View key={item.label} style={styles.activityPill}>
              <AppText variant="smallStrong" color={colors.primary}>
                {item.value}
              </AppText>
              <AppText variant="tiny" color={colors.textSecondary}>
                {item.label}
              </AppText>
            </View>
          ))}
        </View>
        <AppText variant="caption" color={colors.textMuted}>
          {t('reportGeneratedLocally')}
        </AppText>
      </Card>

      <View style={styles.actions}>
        <Button
          label={t('exportCsv')}
          icon="share-outline"
          variant="secondary"
          loading={busy === 'csv'}
          disabled={busy !== null}
          onPress={() => void handleShareCsv()}
          fullWidth
        />
        <Button
          label={t('exportPdf')}
          icon="document-text-outline"
          loading={busy === 'pdf'}
          disabled={busy !== null}
          onPress={() => void handleSharePdf()}
          fullWidth
        />
        <Button
          label={t('copyCsv')}
          icon="copy-outline"
          variant="ghost"
          loading={busy === 'copy'}
          disabled={busy !== null}
          onPress={() => void handleCopyCsv()}
          fullWidth
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.huge,
    gap: spacing.md,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  kpiCard: {
    flex: 1,
    gap: 3,
  },
  card: {
    gap: spacing.sm,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  animalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  flex1: {
    flex: 1,
    gap: 1,
  },
  activityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  activityPill: {
    flexGrow: 1,
    flexBasis: '30%',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: 1,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
