import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppLogo } from '@/components/ui/app-logo';
import { AppText } from '@/components/ui/app-text';
import { colors, radius, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';
import { useFarmData } from './farm-context';

export function OnboardingModal() {
  const { state, loaded, completeOnboarding } = useFarmData();
  const { t } = useLanguage();
  const visible = loaded && !state.onboardingComplete;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => undefined}>
      <View style={styles.overlay}>
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.brand}>
            <AppLogo size={54} />
          </View>
          <AppText variant="heading" center>
            {t('welcomeTitle')}
          </AppText>
          <AppText variant="small" color={colors.textSecondary} center>
            {t('onboardingSubtitle')}
          </AppText>

          <Pressable
            accessibilityRole="button"
            onPress={() => completeOnboarding('sample')}
            style={({ pressed }) => [styles.option, styles.optionPrimary, pressed && styles.pressed]}>
            <View style={styles.optionIcon}>
              <Ionicons name="leaf-outline" size={22} color={colors.textInverse} />
            </View>
            <View style={styles.optionText}>
              <AppText variant="bodyStrong" color={colors.textInverse}>
                {t('trySampleFarm')}
              </AppText>
              <AppText variant="caption" color="#D6E8DC">
                {t('trySampleDesc')}
              </AppText>
            </View>
            <Ionicons name="arrow-forward" size={18} color={colors.textInverse} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => completeOnboarding('empty')}
            style={({ pressed }) => [styles.option, styles.optionSecondary, pressed && styles.pressed]}>
            <View style={[styles.optionIcon, styles.optionIconLight]}>
              <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
            </View>
            <View style={styles.optionText}>
              <AppText variant="bodyStrong">{t('startEmptyFarm')}</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {t('startEmptyDesc')}
              </AppText>
            </View>
            <Ionicons name="arrow-forward" size={18} color={colors.textMuted} />
          </Pressable>

          <AppText variant="tiny" color={colors.textMuted} center>
            {t('onboardingLocalNote')}
          </AppText>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
  },
  brand: {
    alignItems: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    minHeight: 76,
  },
  optionPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionSecondary: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconLight: {
    backgroundColor: colors.accentSoft,
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  pressed: {
    opacity: 0.82,
  },
});
