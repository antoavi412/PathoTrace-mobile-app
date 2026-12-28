import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { CowListItem } from '@/components/cow-list-item';
import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DemoModeBanner, NoticeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/features/language/language-context';
import { useFarmCows } from '@/features/farm/use-farm-cows';
import { countRisk, riskWeight } from '@/utils/risk';
import { relativeTime } from '@/utils/format';
import { canAccessVetWorkspace } from '@/utils/permissions';

export default function VetWorkspaceScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { cows, loaded } = useFarmCows();
  const { t, language } = useLanguage();

  const assigned = useMemo(() => {
    const ids = user?.assignedCowIds;
    const matched = ids?.length
      ? cows.filter((cow) => ids.includes(cow.id) || ids.includes(cow.tagId))
      : cows;
    // Local farm notebooks do not carry backend assignments; fall back to the
    // local herd when none of the server-side ids exist on this device.
    const visible = ids?.length && matched.length === 0 ? cows : matched;
    return [...visible].sort((a, b) => riskWeight(b.riskStatus) - riskWeight(a.riskStatus));
  }, [cows, user?.assignedCowIds]);

  const counts = countRisk(assigned);

  if (!canAccessVetWorkspace(user)) {
    return (
      <Screen>
        <AppHeader title={t('vetWorkspace')} showBack />
        <EmptyState
          icon="lock-closed-outline"
          title={t('vetAccessTitle')}
          message={t('vetAccessMessage')}
          actionLabel={t('backToHome')}
          onAction={() => router.replace('/home')}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <AppHeader
        title={t('vetWorkspaceTitle')}
        subtitle={t('vetSubtitle')}
        showBack
      />

      <DemoModeBanner compact />

      {!loaded ? (
        <LoadingState message={t('loadingCattle')} />
      ) : assigned.length === 0 ? (
        <EmptyState
          icon="medkit-outline"
          title={t('noAssignedCattle')}
          message={t('noAssignedMessage')}
        />
      ) : (
        <>
          <Card style={styles.summary}>
            <View style={styles.summaryItem}>
              <AppText variant="heading">{assigned.length}</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {t('assignedAnimals')}
              </AppText>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryItem}>
              <AppText variant="heading" color={colors.high}>
                {counts.high}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {t('highRisk')}
              </AppText>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryItem}>
              <AppText variant="heading" color={colors.medium}>
                {counts.medium}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {t('mediumRisk')}
              </AppText>
            </View>
          </Card>

          <NoticeBanner
            message={t('vetNotice')}
            tone="info"
            style={styles.notice}
          />

          <View style={styles.listHeader}>
            <AppText variant="subheading">{t('assignedCattle')}</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {t('sortedByRisk')}
            </AppText>
          </View>

          <View style={styles.list}>
            {assigned.map((cow) => (
              <CowListItem
                key={cow.id}
                cow={cow}
                onPress={() => router.push({ pathname: '/cow/[id]', params: { id: cow.id } })}
                subtitle={`${cow.breed}${
                  cow.lastAssessmentAt
                    ? ` · ${t('assessed')} ${relativeTime(cow.lastAssessmentAt, undefined, language)}`
                    : ` · ${t('notAssessed')}`
                }`}
              />
            ))}
          </View>
        </>
      )}

      <Button
        label={t('openFarmDashboard')}
        icon="home-outline"
        variant="secondary"
        onPress={() => router.push('/home')}
        fullWidth
        style={styles.dashboardBtn}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    paddingVertical: spacing.lg,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: colors.border,
  },
  notice: {
    marginTop: spacing.md,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  list: {
    gap: spacing.sm,
  },
  dashboardBtn: {
    marginTop: spacing.xl,
  },
});
