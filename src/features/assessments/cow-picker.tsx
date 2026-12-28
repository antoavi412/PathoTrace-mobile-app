import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CowListItem } from '@/components/cow-list-item';
import { AppText } from '@/components/ui/app-text';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState } from '@/components/ui/states';
import { colors, radius, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';
import type { Cow } from '@/types';

export function CowPicker({
  visible,
  cows,
  selectedId,
  onSelect,
  onClose,
}: {
  visible: boolean;
  cows: Cow[];
  selectedId?: string;
  onSelect: (cow: Cow) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return cows;
    return cows.filter((cow) =>
      [cow.tagId, cow.name, cow.breed, cow.lactationStage]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [cows, search]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel={t('closeLabel')}
        />
        <View
          accessibilityViewIsModal
          style={[styles.sheet, { paddingBottom: Math.max(spacing.md, insets.bottom + spacing.sm) }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <AppText variant="heading">{t('selectAnimal')}</AppText>
              <AppText variant="small" color={colors.textSecondary}>
                {t('selectAnimalDescPicker')}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('closeAnimalPicker')}
              onPress={onClose}
              hitSlop={8}
              style={styles.close}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder={t('searchAnimalsPlaceholder')}
            accessibilityLabel={t('searchAnimalsLabel')}
          />

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            renderItem={({ item }) => (
              <View style={styles.itemRow}>
                <View style={styles.item}>
                  <CowListItem
                    cow={item}
                    onPress={() => {
                      onSelect(item);
                      onClose();
                    }}
                  />
                </View>
                {selectedId === item.id ? (
                  <Ionicons name="checkmark-circle" size={22} color={colors.accent} />
                ) : null}
              </View>
            )}
            ListEmptyComponent={
              <EmptyState
                icon="search-outline"
                title={t('noAnimalsFound')}
                message={t('noAnimalsSearchMessage')}
              />
            }
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingHorizontal: spacing.lg,
    maxHeight: '88%',
    gap: spacing.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    alignSelf: 'center',
    marginTop: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  close: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingBottom: spacing.xl,
    flexGrow: 1,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  item: {
    flex: 1,
  },
  separator: {
    height: spacing.sm,
  },
});
