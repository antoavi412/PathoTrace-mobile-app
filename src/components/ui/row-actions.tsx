import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';

export function RowActions({
  onEdit,
  onDelete,
  editLabel,
  deleteLabel,
}: {
  onEdit?: () => void;
  onDelete?: () => void;
  editLabel?: string;
  deleteLabel?: string;
}) {
  const { t } = useLanguage();
  const resolvedEditLabel = editLabel ?? t('edit');
  const resolvedDeleteLabel = deleteLabel ?? t('delete');
  return (
    <View style={styles.row}>
      {onEdit ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={resolvedEditLabel}
          hitSlop={4}
          onPress={onEdit}
          style={({ pressed }) => [styles.btn, pressed && styles.pressed]}>
          <Ionicons name="create-outline" size={17} color={colors.primary} />
        </Pressable>
      ) : null}
      {onDelete ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={resolvedDeleteLabel}
          hitSlop={4}
          onPress={onDelete}
          style={({ pressed }) => [styles.btn, styles.deleteBtn, pressed && styles.pressed]}>
          <Ionicons name="trash-outline" size={16} color={colors.danger} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    backgroundColor: colors.dangerSoft,
  },
  pressed: {
    opacity: 0.7,
  },
});
