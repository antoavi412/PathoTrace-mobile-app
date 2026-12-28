import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';
import {
  currentMonthKey,
  formatMonthLabel,
  shiftMonthKey,
} from '@/services/farm-data';
import { AppText } from './app-text';

export function MonthSwitcher({
  value,
  onChange,
  style,
  allowAll = true,
}: {
  value: string | null;
  onChange: (monthKey: string | null) => void;
  style?: StyleProp<ViewStyle>;
  allowAll?: boolean;
}) {
  const { t, language } = useLanguage();
  const base = value ?? currentMonthKey();
  const showingAll = allowAll && value === null;

  return (
    <View style={[styles.row, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('previousMonth')}
        hitSlop={6}
        onPress={() => onChange(shiftMonthKey(base, -1))}
        style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}>
        <Ionicons name="chevron-back" size={16} color={colors.text} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={showingAll ? t('allMonths') : t('showAllMonths')}
        onPress={() => {
          if (allowAll && value) onChange(null);
        }}
        style={styles.center}>
        <AppText variant="smallStrong">
          {showingAll ? t('allMonths') : formatMonthLabel(base, language)}
        </AppText>
        {allowAll && value ? (
          <AppText variant="tiny" color={colors.primary}>
            {t('showAllMonths')}
          </AppText>
        ) : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('nextMonth')}
        hitSlop={6}
        onPress={() => onChange(shiftMonthKey(base, 1))}
        style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}>
        <Ionicons name="chevron-forward" size={16} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    gap: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
