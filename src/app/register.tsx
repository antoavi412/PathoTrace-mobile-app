import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppLogo } from '@/components/ui/app-logo';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import type { AppLanguage } from '@/constants/i18n';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/features/auth/auth-context';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';

export default function RegisterScreen() {
  const router = useRouter();
  const { registerFarmer } = useAuth();
  const { updateFarmerMeta } = useFarmData();
  const { language, setLanguage, t } = useLanguage();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [password, setPassword] = useState('');
  const [selectedLang, setSelectedLang] = useState<AppLanguage>(language);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRegister() {
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (village.trim().length < 2) {
      setError('Please enter your village or town.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await setLanguage(selectedLang);
      updateFarmerMeta({
        farmerPhone: phone.trim(),
        farmerVillage: village.trim(),
      });
      await registerFarmer({
        name: name.trim(),
        phone: phone.trim(),
        village: village.trim(),
        language: selectedLang,
        password,
      });
      router.replace('/home');
    } catch {
      setError('Could not create local account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader
        title={t('registerTitle')}
        subtitle={t('registerSubtitle')}
        showBack
        right={<LanguageToggle compact />}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.body}>
        <View style={styles.logoRow}>
          <AppLogo size={52} />
          <View style={styles.logoText}>
            <AppText variant="subheading">PathoTrace</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {t('offlineBadge')}
            </AppText>
          </View>
        </View>

        <Card style={styles.card}>
          {error ? <NoticeBanner message={error} tone="danger" /> : null}

          <TextField
            label={t('fullName')}
            value={name}
            onChangeText={setName}
            placeholder="Karthik Subramanian"
            icon="person-outline"
            required
          />

          <TextField
            label={t('phone')}
            value={phone}
            onChangeText={setPhone}
            placeholder="98422 51024"
            keyboardType="phone-pad"
            icon="call-outline"
            required
          />

          <TextField
            label={t('village')}
            value={village}
            onChangeText={setVillage}
            placeholder="Modakkurichi, Erode"
            icon="location-outline"
            required
          />

          <View style={styles.langField}>
            <AppText variant="smallStrong">{t('language')}</AppText>
            <View style={styles.langRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelectedLang('en')}
                style={[styles.langOption, selectedLang === 'en' && styles.langActive]}>
                <AppText
                  variant="smallStrong"
                  color={selectedLang === 'en' ? colors.textInverse : colors.text}>
                  English
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelectedLang('ta')}
                style={[styles.langOption, selectedLang === 'ta' && styles.langActive]}>
                <AppText
                  variant="smallStrong"
                  color={selectedLang === 'ta' ? colors.textInverse : colors.text}>
                  தமிழ்
                </AppText>
              </Pressable>
            </View>
          </View>

          <TextField
            label={t('password')}
            value={password}
            onChangeText={setPassword}
            placeholder="Create a PIN or password"
            icon="lock-closed-outline"
            secure
            required
          />

          <Button
            label={t('startFarming')}
            icon="checkmark-circle-outline"
            onPress={() => void handleRegister()}
            loading={submitting}
            fullWidth
            size="lg"
          />
        </Card>

        <View style={styles.footerRow}>
          <AppText variant="small" color={colors.textSecondary}>
            {t('alreadyHaveAccount')}{' '}
          </AppText>
          <Pressable accessibilityRole="button" onPress={() => router.back()}>
            <AppText variant="smallStrong" color={colors.primary}>
              {t('signIn')}
            </AppText>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.huge,
  },
  body: {
    gap: spacing.lg,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  logoText: {
    gap: 2,
  },
  card: {
    gap: spacing.md,
  },
  langField: {
    gap: spacing.xs,
  },
  langRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  langOption: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
  },
  langActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
