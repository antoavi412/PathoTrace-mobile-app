import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AlertListItem } from '@/components/alert-list-item';
import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FilterChips } from '@/components/ui/filter-chips';
import { DemoModeBanner, StaleDataNotice } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { colors, spacing } from '@/constants/theme';
import {
  useAlerts,
  useMarkAlertRead,
  useMarkAllAlertsRead,
} from '@/features/alerts/use-alerts';
import { useLanguage } from '@/features/language/language-context';

type Filter = 'all' | 'unread';

export default function AlertsScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [filter, setFilter] = useState<Filter>('all');
  const query = useAlerts();
  const markRead = useMarkAlertRead();
  const markAllRead = useMarkAllAlertsRead();
  const alerts = useMemo(() => query.data?.data ?? [], [query.data]);

  const unread = useMemo(() => alerts.filter((alert) => !alert.read), [alerts]);
  const visible = filter === 'unread' ? unread : alerts;

  function openAlert(alertId: string, cowId: string, assessmentId?: string) {
    markRead.mutate(alertId);
    if (assessmentId) {
      router.push({ pathname: '/assessment/[id]', params: { id: assessmentId } });
      return;
    }
    router.push({ pathname: '/cow/[id]', params: { id: cowId } });
  }

  return (
    <Screen scroll refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader
        title={t('alerts')}
        subtitle={t('alertsSubtitle')}
        showBack
        right={
          unread.length > 0 ? (
            <Button
              label={t('markAll')}
              size="sm"
              variant="secondary"
              loading={markAllRead.isPending}
              onPress={() => markAllRead.mutate(unread.map((alert) => alert.id))}
            />
          ) : undefined
        }
      />

      <DemoModeBanner compact />

      {query.isLoading ? (
        <LoadingState message={t('loadingAlerts')} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <>
          {query.data?.source === 'cache' ? (
            <StaleDataNotice fetchedAt={query.data.fetchedAt} style={styles.spaced} />
          ) : null}

          <Card style={styles.summary}>
            <View style={styles.summaryMain}>
              <AppText variant="heading">{unread.length}</AppText>
              <AppText variant="small" color={colors.textSecondary}>
                {t('unreadAlerts')}
              </AppText>
            </View>
            <AppText variant="caption" color={colors.textMuted} style={styles.summaryNote}>
              {t('alertsSummaryNote')}
            </AppText>
          </Card>

          <View style={styles.filters}>
            <FilterChips
              options={[
                { value: 'all', label: t('allAlerts'), count: alerts.length },
                { value: 'unread', label: t('unread'), count: unread.length },
              ]}
              value={filter}
              onChange={(value) => setFilter(value as Filter)}
              accessibilityLabel={t('filterAlerts')}
            />
          </View>

          {visible.length === 0 ? (
            <EmptyState
              icon={filter === 'unread' ? 'checkmark-done-outline' : 'notifications-off-outline'}
              title={filter === 'unread' ? t('caughtUpTitle') : t('noAlertsTitle')}
              message={
                filter === 'unread' ? t('noUnreadMessage') : t('noAlertsMessage')
              }
              actionLabel={filter === 'unread' ? t('showAllAlerts') : undefined}
              onAction={filter === 'unread' ? () => setFilter('all') : undefined}
            />
          ) : (
            <View style={styles.list}>
              {visible.map((alert) => (
                <AlertListItem
                  key={alert.id}
                  alert={alert}
                  onPress={() => openAlert(alert.id, alert.cowId, alert.assessmentId)}
                />
              ))}
            </View>
          )}

          <AppText variant="caption" color={colors.textMuted} center style={styles.footnote}>
            {t('alertsFootnote')}
          </AppText>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  summaryMain: {
    alignItems: 'center',
    minWidth: 72,
  },
  summaryNote: {
    flex: 1,
  },
  filters: {
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  list: {
    gap: spacing.sm,
  },
  footnote: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  spaced: {
    marginTop: spacing.md,
  },
});
