import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { IS_DEMO_MODE } from '@/constants/config';
import { colors, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';
import { requestPasswordReset } from '@/services/auth-service';
import { getErrorMessage } from '@/utils/errors';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    if (!identifier.trim()) {
      setError(t('identifierRequired'));
      return;
    }
    setSubmitting(true);
    try {
      await requestPasswordReset(identifier.trim());
      setSent(true);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen scroll>
      <View style={styles.header}>
        <AppText variant="title">{t('forgotPasswordTitle')}</AppText>
        <AppText variant="small" color={colors.textSecondary}>
          {t('forgotPasswordSubtitle')}
        </AppText>
      </View>

      {IS_DEMO_MODE ? (
        <>
          <Card style={styles.card}>
            <View style={styles.icon}>
              <Ionicons name="lock-open-outline" size={24} color={colors.primary} />
            </View>
            <AppText variant="subheading" center>
              {t('recoveryUnavailableTitle')}
            </AppText>
            <AppText variant="small" color={colors.textSecondary} center>
              {t('recoveryUnavailableMessage')}
            </AppText>
            <Button
              label={t('backToSignIn')}
              variant="secondary"
              onPress={() => router.replace('/login')}
            />
          </Card>
          <NoticeBanner
            message={t('recoveryBackendNotice')}
            tone="info"
          />
        </>
      ) : (
        <Card style={styles.card}>
          {sent ? (
            <>
              <View style={styles.icon}>
                <Ionicons name="mail-outline" size={24} color={colors.primary} />
              </View>
              <AppText variant="subheading" center>
                {t('requestReceived')}
              </AppText>
              <AppText variant="small" color={colors.textSecondary} center>
                {t('requestReceivedMessage')}
              </AppText>
              <Button label={t('backToSignIn')} onPress={() => router.replace('/login')} />
            </>
          ) : (
            <>
              {error ? <NoticeBanner message={error} tone="danger" /> : null}
              <TextField
                label={t('emailOrUsername')}
                value={identifier}
                onChangeText={setIdentifier}
                placeholder={t('emailPlaceholder')}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                icon="person-outline"
                required
              />
              <Button
                label={t('requestPasswordReset')}
                onPress={() => void handleSubmit()}
                loading={submitting}
                fullWidth
              />
              <Button
                label={t('backToSignIn')}
                variant="ghost"
                onPress={() => router.replace('/login')}
              />
            </>
          )}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.xs,
  },
  card: {
    gap: spacing.md,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
