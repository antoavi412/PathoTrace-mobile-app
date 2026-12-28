import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';
import { AppText } from './app-text';

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useLanguage();

  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch language to English"
        onPress={() => void setLanguage('en')}
        style={[styles.pill, language === 'en' && styles.active]}>
        <AppText
          variant="caption"
          color={language === 'en' ? colors.textInverse : colors.textSecondary}
          style={styles.label}>
          EN
        </AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch language to Tamil"
        onPress={() => void setLanguage('ta')}
        style={[styles.pill, language === 'ta' && styles.active]}>
        <AppText
          variant="caption"
          color={language === 'ta' ? colors.textInverse : colors.textSecondary}
          style={styles.label}>
          தமிழ்
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    padding: 2,
    gap: 2,
  },
  compact: {
    padding: 2,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: {
    backgroundColor: colors.primary,
  },
  label: {
    fontWeight: '700',
  },
});
