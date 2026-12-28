import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';
import { getDueTiming, offsetDateKey } from '@/services/farm-data';
import { AppText } from './app-text';

export function DueBadge({
  dateKey,
  todayKey = offsetDateKey(0),
}: {
  dateKey: string;
  todayKey?: string;
}) {
  const { t } = useLanguage();
  const { timing, days } = getDueTiming(dateKey, todayKey);
  if (timing === 'upcoming') return null;

  const label =
    timing === 'overdue'
      ? t('overdue')
      : timing === 'today'
        ? t('dueToday')
        : days === 1
          ? t('dueTomorrow')
          : `${days} ${t('daysShort')}`;

  const tone =
    timing === 'overdue'
      ? { background: colors.dangerSoft, color: colors.danger }
      : timing === 'today'
        ? { background: colors.warningSoft, color: colors.warning }
        : { background: colors.infoSoft, color: colors.info };

  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]}>
      <AppText variant="tiny" style={{ color: tone.color, fontWeight: '700' }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
});
