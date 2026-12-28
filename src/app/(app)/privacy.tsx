import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DemoModeBanner, NoticeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { colors, radius, spacing } from '@/constants/theme';
import { clearScopedValues } from '@/database';
import { useLanguage } from '@/features/language/language-context';
import { queryClient } from '@/services/query-client';

export default function PrivacyScreen() {
  const { t } = useLanguage();
  const [confirming, setConfirming] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [cleared, setCleared] = useState(false);

  async function handleClearCache() {
    setClearing(true);
    try {
      await clearScopedValues();
      queryClient.clear();
      setCleared(true);
    } finally {
      setClearing(false);
      setConfirming(false);
    }
  }

  return (
    <Screen scroll>
      <AppHeader
        title={t('privacy')}
        subtitle={t('privacyHeaderSubtitle')}
        showBack
      />

      <DemoModeBanner />

      {cleared ? (
        <NoticeBanner
          title={t('cachedClearedTitle')}
          message={t('cachedClearedMessage')}
          tone="success"
          style={styles.spaced}
        />
      ) : null}

      <View style={styles.section}>
        <SectionHeader title={t('whatAppStores')} />
        <Card style={styles.card}>
          <DataPoint
            icon="key-outline"
            title={t('sessionDetailsTitle')}
            body={t('sessionDetailsBody')}
          />
          <DataPoint
            icon="archive-outline"
            title={t('cachedRecordsTitle')}
            body={t('cachedRecordsBody')}
          />
          <DataPoint
            icon="cloud-upload-outline"
            title={t('pendingObservationsTitle')}
            body={t('pendingObservationsBody')}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('howDataUsed')} />
        <Card>
          <AppText variant="small" color={colors.textSecondary}>
            {t('howDataUsedBody')}
          </AppText>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('accessAuthorization')} />
        <Card>
          <AppText variant="small" color={colors.textSecondary}>
            {t('accessAuthorizationBody')}
          </AppText>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('demonstrationData')} />
        <Card>
          <AppText variant="small" color={colors.textSecondary}>
            {t('demonstrationDataBody')}
          </AppText>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader
          title={t('clearCachedData')}
          subtitle={t('clearCachedDataSubtitle')}
        />
        <Card style={styles.card}>
          <AppText variant="small" color={colors.textSecondary}>
            {t('clearCachedDataBody')}
          </AppText>
          <Button
            label={t('clearCachedData')}
            icon="trash-outline"
            variant="secondary"
            onPress={() => setConfirming(true)}
            fullWidth
          />
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('retention')} />
        <Card>
          <AppText variant="small" color={colors.textSecondary}>
            {t('retentionBody')}
          </AppText>
        </Card>
      </View>

      <View style={styles.footer}>
        <AppText variant="caption" color={colors.textMuted} center>
          {t('privacyFooter')}
        </AppText>
      </View>

      <ConfirmDialog
        visible={confirming}
        title={t('clearCachedDataConfirmTitle')}
        message={t('clearCachedDataConfirmMessage')}
        confirmLabel={t('clearData')}
        cancelLabel={t('cancel')}
        destructive
        loading={clearing}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void handleClearCache()}
      />
    </Screen>
  );
}

function DataPoint({
  icon,
  title,
  body,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}) {
  return (
    <View style={styles.dataPoint}>
      <View style={styles.dataIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.dataText}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="small" color={colors.textSecondary}>
          {body}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.lg,
  },
  card: {
    gap: spacing.md,
  },
  dataPoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  dataIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dataText: {
    flex: 1,
    gap: 2,
  },
  footer: {
    marginTop: spacing.xxl,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  spaced: {
    marginBottom: spacing.md,
  },
});
