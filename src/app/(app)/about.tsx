import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { AppLogo } from '@/components/ui/app-logo';
import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';
import { AiDisclaimer, DemoModeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { APP_VERSION } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';

export default function AboutScreen() {
  const { t } = useLanguage();
  return (
    <Screen scroll>
      <AppHeader title={t('about')} showBack />

      <View style={styles.brand}>
        <AppLogo size={80} />
        <View style={styles.brandText}>
          <AppText variant="title" center>
            PathoTrace
          </AppText>
          <AppText variant="small" color={colors.textSecondary} center>
            {t('aboutSubtitle')}
          </AppText>
          <AppText variant="caption" color={colors.textMuted} center>
            {t('versionLabel')} {APP_VERSION}
          </AppText>
        </View>
      </View>

      <DemoModeBanner />

      <Card style={styles.card}>
        <AppText variant="subheading">{t('purpose')}</AppText>
        <AppText variant="small" color={colors.textSecondary}>
          {t('purposeBody')}
        </AppText>
      </Card>

      <View style={styles.section}>
        <SectionHeader title={t('riskEstimatesTitle')} />
        <AiDisclaimer />
        <Card style={styles.spacedCard}>
          <InfoPoint
            icon="analytics-outline"
            title={t('categoryPresentationTitle')}
            body={t('categoryPresentationBody')}
          />
          <InfoPoint
            icon="medkit-outline"
            title={t('professionalJudgementTitle')}
            body={t('professionalJudgementBody')}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('predictionIntegration')} />
        <Card>
          <AppText variant="small" color={colors.textSecondary}>
            {t('predictionIntegrationBody')}
          </AppText>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('whatAppDoesNotDo')} />
        <Card style={styles.spacedCard}>
          <InfoPoint
            icon="close-circle-outline"
            title={t('noInventedRecordsTitle')}
            body={t('noInventedRecordsBody')}
          />
          <InfoPoint
            icon="cloud-offline-outline"
            title={t('localAssessmentsTitle')}
            body={t('localAssessmentsBody')}
          />
          <InfoPoint
            icon="notifications-outline"
            title={t('localRemindersTitle')}
            body={t('localRemindersBody')}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('offlineBehaviour')} />
        <Card>
          <AppText variant="small" color={colors.textSecondary}>
            {t('offlineBehaviourBody')}
          </AppText>
        </Card>
      </View>

      <View style={styles.footer}>
        <AppText variant="caption" color={colors.textMuted} center>
          {t('builtWith')}
        </AppText>
        <AppText variant="caption" color={colors.textMuted} center>
          PathoTrace Mobile · {APP_VERSION}
        </AppText>
      </View>
    </Screen>
  );
}

function InfoPoint({
  icon,
  title,
  body,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}) {
  return (
    <View style={styles.infoPoint}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.infoText}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="small" color={colors.textSecondary}>
          {body}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  brandText: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  card: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  section: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  spacedCard: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  infoPoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    gap: 2,
  },
  footer: {
    marginTop: spacing.xxl,
    marginBottom: spacing.xl,
    gap: spacing.xs,
  },
});
