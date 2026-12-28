import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { colors, radius, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';
import { formatRupee } from '@/services/farm-data';

export interface MilkBarPoint {
  date: string;
  label: string;
  am: number;
  pm: number;
  total: number;
}

export function MilkYieldBarChart({
  data,
  height = 148,
  morningLabel = 'AM',
  eveningLabel = 'PM',
  compact = false,
}: {
  data: MilkBarPoint[];
  height?: number;
  morningLabel?: string;
  eveningLabel?: string;
  compact?: boolean;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(
    data.length > 0 ? data.length - 1 : null
  );
  const maxVal = Math.max(1, ...data.map((d) => d.total));
  const active = selectedIndex !== null ? data[selectedIndex] ?? null : null;
  const showEvery = data.length > 10 ? Math.ceil(data.length / 7) : 1;

  return (
    <View style={styles.chartRoot}>
      {!compact && active ? (
        <View style={styles.tooltipRow}>
          <View style={styles.legendGroup}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
              <AppText variant="caption" color={colors.textSecondary}>
                {morningLabel}
              </AppText>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.accent }]} />
              <AppText variant="caption" color={colors.textSecondary}>
                {eveningLabel}
              </AppText>
            </View>
          </View>
          <AppText variant="caption" color={colors.primary} style={styles.tooltipText}>
            {active.label}: {active.total.toFixed(1)} L ({active.am.toFixed(1)} / {active.pm.toFixed(1)})
          </AppText>
        </View>
      ) : null}

      <View style={[styles.barsFrame, { height }]}>
        <View style={styles.gridLineTop} />
        <View style={styles.gridLineMid} />
        <View style={styles.gridLineBase} />

        <View style={styles.barsRow}>
          {data.map((point, idx) => {
            const totalPct = Math.max(point.total > 0 ? 6 : 0, (point.total / maxVal) * 100);
            const amShare = point.total > 0 ? (point.am / point.total) * 100 : 0;
            const pmShare = point.total > 0 ? (point.pm / point.total) * 100 : 0;
            const isSelected = idx === selectedIndex;

            return (
              <Pressable
                key={point.date}
                accessibilityRole="button"
                accessibilityLabel={`${point.label} ${point.total.toFixed(1)} litres`}
                onPress={() => setSelectedIndex(idx)}
                style={styles.barColumn}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barStack,
                      {
                        height: `${totalPct}%`,
                        maxWidth: data.length > 10 ? 12 : 24,
                        opacity: isSelected || compact ? 1 : 0.72,
                      },
                    ]}>
                    {pmShare > 0 ? (
                      <View
                        style={[
                          styles.barSegmentTop,
                          { flex: pmShare, backgroundColor: isSelected ? colors.accent : '#7DC79C' },
                        ]}
                      />
                    ) : null}
                    {amShare > 0 ? (
                      <View
                        style={[
                          styles.barSegmentBottom,
                          { flex: amShare, backgroundColor: isSelected ? colors.primary : '#31604C' },
                        ]}
                      />
                    ) : null}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.labelsRow}>
        {data.map((point, idx) => (
          <View key={`${point.date}-lbl`} style={styles.labelCell}>
            {idx % showEvery === 0 || idx === data.length - 1 ? (
              <AppText
                variant="tiny"
                color={idx === selectedIndex ? colors.primary : colors.textMuted}
                style={idx === selectedIndex ? styles.labelActive : undefined}>
                {point.label}
              </AppText>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

export interface QualityPoint {
  date: string;
  label: string;
  fat: number;
  snf: number;
}

export function QualityDualChart({ data }: { data: QualityPoint[] }) {
  const { t } = useLanguage();
  const latest = data[data.length - 1];
  const minVal = 3.5;
  const maxVal = 10;
  const chartHeight = 128;

  if (data.length === 0) {
    return (
      <AppText variant="small" color={colors.textSecondary} center>
        {t('noQualityReadings')}
      </AppText>
    );
  }

  return (
    <View style={styles.chartRoot}>
      <View style={styles.tooltipRow}>
        <View style={styles.legendGroup}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
            <AppText variant="caption" color={colors.textSecondary}>
              {t('snf')} {latest ? `${latest.snf.toFixed(1)}%` : ''}
            </AppText>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.medium }]} />
            <AppText variant="caption" color={colors.textSecondary}>
              {t('fat')} {latest ? `${latest.fat.toFixed(1)}%` : ''}
            </AppText>
          </View>
        </View>
        <AppText variant="caption" color={colors.textMuted}>
          {t('rangeLabel')} {minVal}–{maxVal}%
        </AppText>
      </View>

      <View style={[styles.barsFrame, { height: chartHeight }]}>
        <View style={styles.gridLineTop} />
        <View style={styles.gridLineMid} />
        <View style={styles.gridLineBase} />

        <View style={styles.qualityRow}>
          {data.map((pt) => {
            const snfPct = Math.min(100, Math.max(4, ((pt.snf - minVal) / (maxVal - minVal)) * 100));
            const fatPct = Math.min(100, Math.max(4, ((pt.fat - minVal) / (maxVal - minVal)) * 100));
            return (
              <View key={pt.date} style={styles.qualityCol}>
                <View style={styles.qualityTrack}>
                  <View style={[styles.qualityStem, { height: `${snfPct}%`, backgroundColor: '#D6E8DD' }]} />
                  <View style={[styles.qualityDot, { bottom: `${snfPct}%`, backgroundColor: colors.primary }]} />
                  <View style={[styles.qualityDot, { bottom: `${fatPct}%`, backgroundColor: colors.medium }]} />
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.labelsRow}>
        {data.map((pt) => (
          <View key={`${pt.date}-q`} style={styles.labelCell}>
            <AppText variant="tiny" color={colors.textMuted}>
              {pt.label}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

export function CashFlowCompareChart({
  income,
  feedCost,
  vetCost,
  incomeLabel,
  expenseLabel,
  netLabel,
}: {
  income: number;
  feedCost: number;
  vetCost: number;
  incomeLabel?: string;
  expenseLabel?: string;
  netLabel?: string;
}) {
  const { t } = useLanguage();
  const resolvedIncomeLabel = incomeLabel ?? t('milkIncomeShort');
  const resolvedExpenseLabel = expenseLabel ?? t('feedVetExpense');
  const resolvedNetLabel = netLabel ?? t('netProfit');
  const expenses = feedCost + vetCost;
  const maxVal = Math.max(1, income, expenses);
  const net = income - expenses;

  return (
    <View style={styles.cashRoot}>
      <View style={styles.cashRow}>
        <View style={styles.cashHeader}>
          <AppText variant="smallStrong">{resolvedIncomeLabel}</AppText>
          <AppText variant="smallStrong" color={colors.primary}>
            {formatRupee(income)}
          </AppText>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${(income / maxVal) * 100}%`, backgroundColor: colors.primary },
            ]}
          />
        </View>
      </View>

      <View style={styles.cashRow}>
        <View style={styles.cashHeader}>
          <AppText variant="smallStrong">{resolvedExpenseLabel}</AppText>
          <AppText variant="smallStrong" color={colors.warning}>
            {formatRupee(expenses)}
          </AppText>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${(expenses / maxVal) * 100}%`, backgroundColor: colors.medium },
            ]}
          />
        </View>
      </View>

      <View style={styles.netRow}>
        <AppText variant="small" color={colors.textSecondary}>
          {resolvedNetLabel}
        </AppText>
        <AppText variant="subheading" color={net >= 0 ? colors.success : colors.danger}>
          {net >= 0 ? '+' : ''}
          {formatRupee(net)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chartRoot: {
    gap: spacing.sm,
  },
  tooltipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  legendGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tooltipText: {
    fontWeight: '700',
  },
  barsFrame: {
    position: 'relative',
    justifyContent: 'flex-end',
  },
  gridLineTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 4,
    height: 1,
    backgroundColor: colors.border,
    opacity: 0.65,
  },
  gridLineMid: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    backgroundColor: colors.border,
    opacity: 0.5,
  },
  gridLineBase: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundColor: colors.borderStrong,
  },
  barsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
    paddingTop: 8,
  },
  barColumn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barTrack: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barStack: {
    width: '72%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    overflow: 'hidden',
    flexDirection: 'column',
  },
  barSegmentTop: {
    width: '100%',
  },
  barSegmentBottom: {
    width: '100%',
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  labelCell: {
    flex: 1,
    alignItems: 'center',
  },
  labelActive: {
    fontWeight: '700',
  },
  qualityRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  qualityCol: {
    flex: 1,
    alignItems: 'center',
  },
  qualityTrack: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    position: 'relative',
  },
  qualityStem: {
    position: 'absolute',
    bottom: 0,
    width: 3,
    borderRadius: 2,
  },
  qualityDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.surface,
    marginBottom: -5,
  },
  cashRoot: {
    gap: spacing.md,
  },
  cashRow: {
    gap: 6,
  },
  cashHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTrack: {
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  netRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
