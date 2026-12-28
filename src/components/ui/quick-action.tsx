import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from './app-text';

export function QuickAction({
  icon,
  title,
  subtitle,
  onPress,
  tone = colors.primary,
  soft = colors.accentSoft,
  compact = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
  tone?: string;
  soft?: string;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        compact && styles.compactContainer,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.icon, compact && styles.compactIcon, { backgroundColor: soft }]}>
        <Ionicons name={icon} size={20} color={tone} />
      </View>
      <View style={[styles.text, compact && styles.compactText]}>
        <AppText variant="smallStrong" numberOfLines={2}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 140,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 120,
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  compactIcon: {
    marginBottom: 0,
  },
  text: {
    gap: 2,
  },
  compactText: {
    flex: 1,
  },
  pressed: {
    opacity: 0.75,
  },
});
