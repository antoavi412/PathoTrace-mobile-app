import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { MenuRow } from '@/components/ui/menu-row';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { TextField } from '@/components/ui/text-field';
import { APP_VERSION } from '@/constants/config';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/auth-context';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import { usePreferences } from '@/features/settings/use-preferences';
import {
  ensureNotificationPermissions,
  getNotificationPermissionState,
  syncScheduledReminders,
} from '@/services/notifications';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, updateProfile, logout } = useAuth();
  const { state, updateFarmerMeta } = useFarmData();
  const { preferences, loading, updateNotifications } = usePreferences();
  const { t, language } = useLanguage();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [togglingReminders, setTogglingReminders] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);

  async function handleSaveProfile() {
    setSaved(false);
    setNameError(null);
    if (name.trim().length < 2) {
      setNameError(t('nameRequired'));
      return;
    }
    setSaving(true);
    try {
      const nextPhone = phone.trim() || undefined;
      await updateProfile({ name: name.trim(), phone: nextPhone });
      updateFarmerMeta({ farmerPhone: phone.trim() || state.farmerPhone });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleReminders(next: boolean) {
    setReminderError(null);
    if (!next) {
      updateFarmerMeta({ notificationsEnabled: false });
      await syncScheduledReminders({ ...state, notificationsEnabled: false }, false, language);
      return;
    }
    setTogglingReminders(true);
    try {
      const granted = await ensureNotificationPermissions();
      if (!granted) {
        const permission = await getNotificationPermissionState();
        setReminderError(
          permission === 'unavailable'
            ? t('notificationPermissionUnavailable')
            : t('notificationPermissionDenied')
        );
        return;
      }
      updateFarmerMeta({ notificationsEnabled: true });
      await syncScheduledReminders({ ...state, notificationsEnabled: true }, true, language);
    } catch {
      setReminderError(t('notificationPermissionUnavailable'));
    } finally {
      setTogglingReminders(false);
    }
  }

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
      <AppHeader
        title={t('settings')}
        subtitle={t('settingsDataSubtitle')}
        showBack
      />

      <View style={styles.section}>
        <SectionHeader title={t('profileSection')} subtitle={t('profileSectionSubtitle')} />
        <Card style={styles.card}>
          {saved ? <NoticeBanner message={t('profileSaved')} tone="success" /> : null}
          <TextField
            label={t('fullName')}
            value={name}
            onChangeText={(value) => {
              setName(value);
              setSaved(false);
            }}
            autoCapitalize="words"
            icon="person-outline"
            error={nameError ?? undefined}
            required
          />
          <TextField
            label={t('phone')}
            value={phone}
            onChangeText={(value) => {
              setPhone(value);
              setSaved(false);
            }}
            placeholder={t('phonePlaceholder')}
            keyboardType="phone-pad"
            icon="call-outline"
          />
          <TextField
            label={t('email')}
            value={user?.email ?? ''}
            editable={false}
            icon="mail-outline"
            hint={t('emailHint')}
          />
          <Button
            label={t('saveProfile')}
            icon="checkmark-outline"
            onPress={() => void handleSaveProfile()}
            loading={saving}
            fullWidth
          />
          <AppText variant="caption" color={colors.textMuted}>
            {t('profileLocalNote')}
          </AppText>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader
          title={t('notificationsSection')}
          subtitle={t('notificationsSectionSubtitle')}
        />
        <Card style={styles.card}>
          {reminderError ? <NoticeBanner message={reminderError} tone="danger" /> : null}
          <SwitchRow
            title={t('reminderNotifications')}
            description={t('reminderNotificationsDesc')}
            value={state.notificationsEnabled}
            disabled={togglingReminders}
            onChange={(value) => void handleToggleReminders(value)}
          />
          <View style={styles.divider} />
          <AppText variant="smallStrong" color={colors.textSecondary}>
            {t('riskAlertsSection')}
          </AppText>
          {loading ? (
            <AppText variant="small" color={colors.textSecondary}>
              {t('loading')}
            </AppText>
          ) : (
            <>
              <SwitchRow
                title={t('highRiskAlerts')}
                description={t('highRiskAlertsDesc')}
                value={preferences.notifications.high}
                onChange={(value) => void updateNotifications({ high: value })}
              />
              <View style={styles.divider} />
              <SwitchRow
                title={t('mediumRiskAlerts')}
                description={t('mediumRiskAlertsDesc')}
                value={preferences.notifications.medium}
                onChange={(value) => void updateNotifications({ medium: value })}
              />
              <View style={styles.divider} />
              <SwitchRow
                title={t('lowRiskAlerts')}
                description={t('lowRiskAlertsDesc')}
                value={preferences.notifications.low}
                onChange={(value) => void updateNotifications({ low: value })}
              />
            </>
          )}
          <AppText variant="caption" color={colors.textMuted}>
            {t('preferencesLocalNote')}
          </AppText>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('farmDataSection')} subtitle={t('farmDataSubtitle')} />
        <Card padded={false} style={styles.menuCard}>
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
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={t('sessionSection')} subtitle={t('sessionSubtitle')} />
        <Card style={styles.card}>
          <Button
            label={t('signOut')}
            icon="log-out-outline"
            variant="danger"
            onPress={() => setConfirmingLogout(true)}
            fullWidth
          />
          <AppText variant="caption" color={colors.textMuted}>
            {t('signOutConfirmMessage')}
          </AppText>
        </Card>
      </View>

      <View style={styles.footer}>
        <AppText variant="caption" color={colors.textMuted} center>
          PathoTrace v{APP_VERSION}
        </AppText>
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

function SwitchRow({
  title,
  description,
  value,
  onChange,
  disabled = false,
}: {
  title: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchText}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="small" color={colors.textSecondary}>
          {description}
        </AppText>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.borderStrong, true: colors.accent }}
        thumbColor={colors.surface}
        accessibilityLabel={title}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.huge,
  },
  section: {
    marginBottom: spacing.xl,
  },
  card: {
    gap: spacing.md,
  },
  menuCard: {
    paddingHorizontal: spacing.lg,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  switchText: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  footer: {
    paddingBottom: spacing.xl,
  },
});
