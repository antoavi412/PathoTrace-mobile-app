import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { KeyValueRow } from '@/components/ui/key-value-row';
import {
  AiDisclaimer,
  DemoModeBanner,
  NoticeBanner,
  StaleDataNotice,
} from '@/components/ui/notice-banner';
import { RiskGauge } from '@/components/ui/risk-gauge';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { colors, spacing } from '@/constants/theme';
import { useAssessment } from '@/features/assessments/use-assessments';
import { useLanguage } from '@/features/language/language-context';
import { formatDateTime, formatLiters, formatNumber, relativeTime } from '@/utils/format';

export default function AssessmentDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const assessmentId = Array.isArray(params.id) ? params.id[0] : params.id;
  const query = useAssessment(assessmentId);
  const { t, language } = useLanguage();

  if (query.isLoading) {
    return (
      <Screen>
        <AppHeader title={t('assessmentResultTitle')} showBack />
        <LoadingState message={t('loadingAssessment')} />
      </Screen>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Screen>
        <AppHeader title={t('assessmentResultTitle')} showBack />
        <ErrorState
          error={query.error ?? new Error(t('assessmentNotFound'))}
          title={t('unableToLoadAssessment')}
          onRetry={() => void query.refetch()}
        />
      </Screen>
    );
  }

  const assessment = query.data.data;

  return (
    <Screen scroll>
      <AppHeader
        title={t('assessmentResultTitle')}
        subtitle={`${assessment.cowTagId}${assessment.cowName ? ` · ${assessment.cowName}` : ''}`}
        showBack
      />

      <DemoModeBanner compact />

      {query.data.source === 'cache' ? (
        <StaleDataNotice fetchedAt={query.data.fetchedAt} style={styles.spaced} />
      ) : null}

      <Card style={styles.resultCard} raised>
        <View style={styles.resultHeader}>
          <StatusBadge status={assessment.category} />
          <AppText variant="caption" color={colors.textMuted}>
            {relativeTime(assessment.createdAt, undefined, language)}
          </AppText>
        </View>
        <RiskGauge status={assessment.category} caption={t('recordedRisk')} />
        <AppText variant="small" color={colors.textSecondary} center>
          {t('recordedAtLabel')} {formatDateTime(assessment.createdAt)}
        </AppText>
        {assessment.probability !== undefined ? (
          <View style={styles.probability}>
            <AppText variant="caption" color={colors.textSecondary}>
              {t('modelProbability')}
            </AppText>
            <AppText variant="subheading">
              {assessment.probability.toLocaleString('en-GB')}
            </AppText>
            <AppText variant="caption" color={colors.textMuted} center>
              {t('probabilityReturnedNote')}
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" color={colors.textMuted} center>
            {t('noProbabilityNote')}
          </AppText>
        )}
      </Card>

      {assessment.isDemonstration ? (
        <NoticeBanner
          title={t('sampleResultTitle')}
          message={t('sampleResultMessage')}
          tone="warning"
          style={styles.notice}
        />
      ) : null}

      <AiDisclaimer />

      <View style={styles.section}>
        <SectionHeader title={t('recordedInputs')} subtitle={t('recordedInputsSubtitle')} />
        <Card>
          <KeyValueRow label={t('animal')} value={`${assessment.cowTagId}${assessment.cowName ? ` · ${assessment.cowName}` : ''}`} />
          <KeyValueRow label={t('milkYield')} value={formatLiters(assessment.input.milkYieldLiters)} />
          <KeyValueRow
            label={t('somaticCellCount')}
            value={`${formatNumber(assessment.input.somaticCellCount)} cells/mL`}
          />
          <KeyValueRow
            label={t('milkTemperature')}
            value={`${assessment.input.milkTemperatureC} °C`}
          />
          <KeyValueRow
            label={t('daysInMilk')}
            value={`${assessment.input.daysInMilk} ${t('daysLabel')}`}
          />
          <KeyValueRow
            label={t('lactationNumber')}
            value={String(assessment.input.lactationNumber)}
          />
          {assessment.modelVersion ? (
            <KeyValueRow label={t('modelVersion')} value={assessment.modelVersion} />
          ) : null}
        </Card>
      </View>

      {assessment.note ? (
        <View style={styles.section}>
          <SectionHeader title={t('recordNote')} />
          <Card>
            <AppText variant="small" color={colors.textSecondary}>
              {assessment.note}
            </AppText>
          </Card>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          label={t('viewCattleProfile')}
          icon="paw-outline"
          variant="secondary"
          onPress={() =>
            router.push({ pathname: '/cow/[id]', params: { id: assessment.cowId } })
          }
          fullWidth
        />
        <Button
          label={t('requestAnotherAssessment')}
          icon="pulse-outline"
          onPress={() =>
            router.push({ pathname: '/assessment/new', params: { cowId: assessment.cowId } })
          }
          fullWidth
        />
      </View>

      <AppText variant="caption" color={colors.textMuted} center style={styles.footnote}>
        {t('assessmentDetailFootnote')}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  resultCard: {
    gap: spacing.md,
    marginTop: spacing.lg,
    alignItems: 'stretch',
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  probability: {
    alignItems: 'center',
    gap: 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  notice: {
    marginTop: spacing.md,
  },
  section: {
    marginTop: spacing.xl,
  },
  actions: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  footnote: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  spaced: {
    marginBottom: spacing.md,
  },
});
