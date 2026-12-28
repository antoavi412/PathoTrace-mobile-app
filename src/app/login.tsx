import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppLogo } from '@/components/ui/app-logo';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { DEMO_ACCOUNTS, IS_DEMO_MODE } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/features/language/language-context';
import { getErrorMessage } from '@/utils/errors';
import { hasErrors, validateLoginForm, type FieldErrors } from '@/utils/validation';

const FARMER_DEMO = DEMO_ACCOUNTS.find((a) => a.role === 'farmer');
const VET_DEMO = DEMO_ACCOUNTS.find((a) => a.role === 'veterinarian');

export default function LoginScreen() {
  const router = useRouter();
  const { status, user, login, sessionExpired } = useAuth();
  const { t } = useLanguage();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(user?.role === 'veterinarian' ? '/vet' : '/home');
    }
  }, [status, user?.role, router]);

  async function handleSubmit() {
    setServerError(null);
    const validationErrors = validateLoginForm(identifier, password, t);
    setErrors(validationErrors);
    if (hasErrors(validationErrors)) return;

    setSubmitting(true);
    try {
      await login(identifier, password);
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(account: (typeof DEMO_ACCOUNTS)[number] | undefined) {
    if (!account) return;
    setIdentifier(account.identifier);
    setPassword(account.password);
    setErrors({});
    setServerError(null);
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <View style={styles.keyboard}>
        <View style={styles.topBar}>
          <View style={styles.offlinePill}>
            <View style={styles.offlineDot} />
            <AppText variant="tiny" color={colors.primary}>
              {t('offlineBadge')}
            </AppText>
          </View>
          <LanguageToggle compact />
        </View>

        <View style={styles.brand}>
          <AppLogo size={76} />
          <View style={styles.brandText}>
            <AppText variant="display">PathoTrace</AppText>
            <AppText variant="small" color={colors.textSecondary} center>
              {t('tagline')}
            </AppText>
          </View>
        </View>

        {sessionExpired ? (
          <NoticeBanner
            title={t('sessionExpiredTitle')}
            message={t('sessionExpiredMessage')}
            tone="danger"
          />
        ) : null}

        <Card style={styles.formCard}>
          <View style={styles.formHeader}>
            <AppText variant="heading">{t('welcomeBack')}</AppText>
            <AppText variant="small" color={colors.textSecondary}>
              {t('signInSubtitle')}
            </AppText>
          </View>

          {serverError ? (
            <NoticeBanner title={t('signInFailed')} message={serverError} tone="danger" />
          ) : null}

          <TextField
            label={t('phoneOrEmail')}
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="98422 51024 / farmer@pathotrace.demo"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            icon="person-outline"
            error={errors.identifier}
            returnKeyType="next"
            required
          />

          <TextField
            label={t('password')}
            value={password}
            onChangeText={setPassword}
            placeholder={t('passwordPlaceholder')}
            icon="lock-closed-outline"
            secure
            error={errors.password}
            returnKeyType="go"
            onSubmitEditing={() => void handleSubmit()}
            required
          />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/forgot-password')}
            style={styles.forgot}>
            <AppText variant="smallStrong" color={colors.primary}>
              {t('forgotPassword')}
            </AppText>
          </Pressable>

          <Button
            label={t('signIn')}
            icon="log-in-outline"
            onPress={() => void handleSubmit()}
            loading={submitting}
            fullWidth
            size="lg"
          />
        </Card>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/register')}
          style={({ pressed }) => [styles.registerCard, pressed && styles.pressed]}>
          <View style={styles.registerLeft}>
            <View style={styles.registerIcon}>
              <Ionicons name="person-add-outline" size={18} color={colors.primary} />
            </View>
            <View>
              <AppText variant="smallStrong">{t('newFarmerPrompt')}</AppText>
              <AppText variant="caption" color={colors.primary}>
                {t('registerHere')}
              </AppText>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>

        {IS_DEMO_MODE && FARMER_DEMO ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('fillFarmerDemoLabel')}
            onPress={() => fillDemo(FARMER_DEMO)}
            style={({ pressed }) => [styles.demoRow, pressed && styles.pressed]}>
            <Ionicons name="leaf-outline" size={16} color={colors.primary} />
            <AppText variant="caption" color={colors.textSecondary} style={styles.demoText}>
              {t('demoFarmerHint')}: {FARMER_DEMO.identifier} ({FARMER_DEMO.password})
            </AppText>
            <AppText variant="caption" color={colors.primary} style={styles.useText}>
              {t('useLabel')}
            </AppText>
          </Pressable>
        ) : null}

        {IS_DEMO_MODE && VET_DEMO ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('fillVetDemoLabel')}
            onPress={() => fillDemo(VET_DEMO)}
            style={({ pressed }) => [styles.demoRow, pressed && styles.pressed]}>
            <Ionicons name="medkit-outline" size={16} color={colors.primary} />
            <AppText variant="caption" color={colors.textSecondary} style={styles.demoText}>
              {t('demoVetHint')}: {VET_DEMO.identifier} ({VET_DEMO.password})
            </AppText>
            <AppText variant="caption" color={colors.primary} style={styles.useText}>
              {t('useLabel')}
            </AppText>
          </Pressable>
        ) : null}

        <View style={styles.security}>
          <Ionicons name="shield-checkmark-outline" size={14} color={colors.textMuted} />
          <AppText variant="caption" color={colors.textMuted} center>
            {t('securityNote')}
          </AppText>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.md,
    paddingBottom: spacing.huge,
  },
  keyboard: {
    flex: 1,
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  offlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  brand: {
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  brandText: {
    alignItems: 'center',
    gap: 4,
  },
  formCard: {
    gap: spacing.md,
  },
  formHeader: {
    gap: 2,
  },
  forgot: {
    alignSelf: 'flex-end',
    paddingVertical: 2,
  },
  registerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  registerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  registerIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  demoText: {
    flex: 1,
  },
  useText: {
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.76,
  },
  security: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
  },
});
