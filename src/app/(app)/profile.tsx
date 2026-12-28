import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { MenuRow } from '@/components/ui/menu-row';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { APP_VERSION } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/auth-context';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import { canAccessVetWorkspace } from '@/utils/permissions';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { state, updateFarmerMeta } = useFarmData();
  const { t } = useLanguage();
  const isVet = canAccessVetWorkspace(user);
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      router.replace('/login');
    } finally {
      setLoggingOut(false);
      setConfirmingLogout(false);
    }
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader title={t('profile')} showBack onBack={() => router.back()} />

      <Card style={styles.identity}>
        <View style={styles.identityTop}>
          <Avatar name={user?.name ?? t('profileFallbackName')} size={58} />
          <View style={styles.identityText}>
            <AppText variant="heading">{user?.name ?? t('profileFallbackName')}</AppText>
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={13} color={colors.textSecondary} />
              <AppText variant="small" color={colors.textSecondary}>
                {user?.farmName || state.farmerVillage}
              </AppText>
            </View>
            <View style={styles.savedPill}>
              <View style={styles.savedDot} />
              <AppText variant="tiny" color={colors.primary}>
                {t('savedOnDevice')}
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.details}>
          <View style={styles.detailRow}>
            <AppText variant="caption" color={colors.textMuted}>
              {t('phone')}
            </AppText>
            <AppText variant="smallStrong">{user?.phone ?? state.farmerPhone}</AppText>
          </View>
          <View style={styles.detailRow}>
            <AppText variant="caption" color={colors.textMuted}>
              {t('village')}
            </AppText>
            <AppText variant="smallStrong">{user?.farmName ?? state.farmerVillage}</AppText>
          </View>
        </View>
      </Card>

      <View style={styles.section}>
        <SectionHeader title={t('preferences')} />
        <Card style={styles.prefCard}>
          <View style={styles.prefRow}>
            <View style={styles.prefText}>
              <AppText variant="bodyStrong">{t('language')}</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                English / தமிழ்
              </AppText>
            </View>
            <LanguageToggle compact />
          </View>
          <View style={styles.divider} />
          <View style={styles.prefRow}>
            <View style={styles.prefText}>
              <AppText variant="bodyStrong">{t('govtNotifications')}</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {t('govtNotificationsDesc')}
              </AppText>
            </View>
            <Switch
              value={state.govtAlertsEnabled}
              onValueChange={(value) => updateFarmerMeta({ govtAlertsEnabled: value })}
              trackColor={{ false: colors.borderStrong, true: colors.accent }}
              thumbColor={colors.surface}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.prefRow}>
            <View style={styles.prefText}>
              <AppText variant="bodyStrong">{t('offlineStorage')}</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {t('offlineDesc')}
              </AppText>
            </View>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          </View>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('information')} />
        <Card padded={false} style={styles.menuCard}>
          {isVet ? (
            <>
              <MenuRow
                icon="medkit-outline"
                title={t('vetWorkspace')}
                subtitle={t('vetWorkspaceSubtitle')}
                onPress={() => router.push('/vet')}
              />
              <View style={styles.divider} />
            </>
          ) : null}
          <MenuRow
            icon="settings-outline"
            title={t('settings')}
            subtitle={t('settingsDataSubtitle')}
            onPress={() => router.push('/settings')}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="bar-chart-outline"
            title={t('monthlyReport')}
            subtitle={t('monthlyReportSubtitle')}
            onPress={() => router.push('/report')}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="cloud-upload-outline"
            title={t('backupRestore')}
            subtitle={t('backupRestoreSubtitle')}
            onPress={() => router.push('/backup')}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="shield-checkmark-outline"
            title={t('privacy')}
            subtitle={t('privacySubtitle')}
            onPress={() => router.push('/privacy')}
          />
          <View style={styles.divider} />
          <MenuRow
            icon="information-circle-outline"
            title={t('about')}
            subtitle={`v${APP_VERSION}`}
            onPress={() => router.push('/about')}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <Card padded={false} style={styles.menuCard}>
          <MenuRow
            icon="log-out-outline"
            title={t('signOut')}
            subtitle={t('signOutSubtitle')}
            tone={colors.danger}
            soft={colors.dangerSoft}
            destructive
            onPress={() => setConfirmingLogout(true)}
          />
        </Card>
      </View>

      <ConfirmDialog
        visible={confirmingLogout}
        title={t('signOutConfirmTitle')}
        message={t('signOutConfirmMessage')}
        confirmLabel={t('signOut')}
        cancelLabel={t('cancel')}
        destructive
        loading={loggingOut}
        onCancel={() => setConfirmingLogout(false)}
        onConfirm={() => void handleLogout()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.huge,
  },
  identity: {
    gap: spacing.md,
  },
  identityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identityText: {
    flex: 1,
    gap: 3,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    marginTop: 2,
  },
  savedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  details: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  section: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  prefCard: {
    gap: spacing.md,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  prefText: {
    flex: 1,
    gap: 2,
  },
  menuCard: {
    paddingHorizontal: spacing.lg,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
