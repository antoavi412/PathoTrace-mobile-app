import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FilterChips } from '@/components/ui/filter-chips';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { RowActions } from '@/components/ui/row-actions';
import { Screen } from '@/components/ui/screen';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState } from '@/components/ui/states';
import { colors, radius, spacing } from '@/constants/theme';
import { AnimalFormModal } from '@/features/farm/animal-form-modal';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import { formatAgeLabel, offsetDateKey } from '@/services/farm-data';
import type { AnimalStatus, FarmAnimal } from '@/types/farm';

type HerdFilter = 'all' | 'cow' | 'buffalo' | 'attention';

export default function HerdScreen() {
  const router = useRouter();
  const { state, deleteAnimal } = useFarmData();
  const { t } = useLanguage();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<HerdFilter>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FarmAnimal | undefined>(undefined);
  const [deleting, setDeleting] = useState<FarmAnimal | null>(null);

  const todayKey = offsetDateKey(0);

  function statusMeta(status: AnimalStatus): { label: string; bg: string; fg: string } {
    switch (status) {
      case 'milking':
        return { label: t('statusMilking'), bg: colors.lowSoft, fg: colors.low };
      case 'pregnant':
        return { label: t('statusPregnant'), bg: colors.infoSoft, fg: colors.info };
      case 'attention':
        return { label: t('statusAttention'), bg: colors.highSoft, fg: colors.high };
      default:
        return { label: t('statusDry'), bg: colors.surfaceMuted, fg: colors.textSecondary };
    }
  }

  const milkByAnimalToday = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of state.milkEntries) {
      if (m.date === todayKey && m.animalId) {
        map.set(m.animalId, (map.get(m.animalId) ?? 0) + m.litres);
      }
    }
    return map;
  }, [state.milkEntries, todayKey]);

  const filterOptions = useMemo(
    () => [
      { value: 'all', label: t('all'), count: state.animals.length },
      {
        value: 'cow',
        label: t('cow'),
        count: state.animals.filter((a) => a.species === 'cow').length,
      },
      {
        value: 'buffalo',
        label: t('buffalo'),
        count: state.animals.filter((a) => a.species === 'buffalo').length,
      },
      {
        value: 'attention',
        label: t('attention'),
        count: state.animals.filter((a) => a.status === 'attention').length,
      },
    ],
    [state.animals, t]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.animals.filter((a) => {
      const matchFilter =
        filter === 'all' ||
        (filter === 'cow' && a.species === 'cow') ||
        (filter === 'buffalo' && a.species === 'buffalo') ||
        (filter === 'attention' && a.status === 'attention');
      const matchSearch =
        !q ||
        a.earTag.toLowerCase().includes(q) ||
        (a.name ?? '').toLowerCase().includes(q) ||
        a.breed.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [state.animals, search, filter]);

  function renderAnimal({ item }: { item: FarmAnimal }) {
    const meta = statusMeta(item.status);
    const litresToday = milkByAnimalToday.get(item.id) ?? 0;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.earTag}
        onPress={() => router.push({ pathname: '/cow/[id]', params: { id: item.id } })}
        style={({ pressed }) => [styles.rowCard, pressed && styles.pressed]}>
        <View
          style={[
            styles.speciesIcon,
            { backgroundColor: item.species === 'buffalo' ? colors.infoSoft : colors.accentSoft },
          ]}>
          {item.photoUri ? (
            <Image source={{ uri: item.photoUri }} style={styles.avatarImage} />
          ) : (
            <MaterialCommunityIcons
              name="cow"
              size={22}
              color={item.species === 'buffalo' ? colors.info : colors.primary}
            />
          )}
        </View>

        <View style={styles.rowBody}>
          <View style={styles.titleLine}>
            <AppText variant="bodyStrong">{item.earTag}</AppText>
            {item.name ? (
              <AppText variant="small" color={colors.textSecondary}>
                · {item.name}
              </AppText>
            ) : null}
          </View>
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
            {item.breed} · {formatAgeLabel(item.ageMonths, t('yrs'))} · {item.calvingCount}{' '}
            {t('calvings')}
          </AppText>
          <View style={styles.statusLine}>
            <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
              <AppText variant="tiny" style={{ color: meta.fg }}>
                {meta.label}
              </AppText>
            </View>
            {litresToday > 0 ? (
              <AppText variant="tiny" color={colors.primary}>
                {litresToday.toFixed(1)} L {t('today')}
              </AppText>
            ) : null}
          </View>
        </View>

        <RowActions
          editLabel={t('editAnimal')}
          deleteLabel={t('deleteAnimal')}
          onEdit={() => {
            setEditing(item);
            setFormOpen(true);
          }}
          onDelete={() => setDeleting(item)}
        />
      </Pressable>
    );
  }

  return (
    <Screen padded={false}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderAnimal}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <AppHeader
              title={t('myHerd')}
              subtitle={`${state.animals.length} ${t('animalsCount')} · ${t('herdHint')}`}
              right={
                <View style={styles.headerRight}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('addAnimal')}
                    onPress={() => {
                      setEditing(undefined);
                      setFormOpen(true);
                    }}
                    hitSlop={4}
                    style={({ pressed }) => [styles.addPill, pressed && styles.pressed]}>
                    <Ionicons name="add" size={16} color={colors.textInverse} />
                    <AppText variant="caption" color={colors.textInverse} style={styles.addLabel}>
                      {t('add')}
                    </AppText>
                  </Pressable>
                  <ProfileAvatarButton size={38} />
                </View>
              }
            />

            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder={t('searchHerd')}
              accessibilityLabel={t('searchHerd')}
            />

            <FilterChips
              options={filterOptions}
              value={filter}
              onChange={(value) => setFilter(value as HerdFilter)}
              accessibilityLabel={t('filterHerd')}
            />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title={t('noAnimalsTitle')}
            message={t('noAnimalsMessage')}
            actionLabel={t('addAnimal')}
            onAction={() => {
              setEditing(undefined);
              setFormOpen(true);
            }}
          />
        }
      />

      <AnimalFormModal
        visible={formOpen}
        animal={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(undefined);
        }}
      />

      <ConfirmDialog
        visible={deleting !== null}
        title={t('deleteAnimalTitle')}
        message={t('deleteAnimalMessage')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteAnimal(deleting.id);
          setDeleting(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  headerBlock: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 38,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  addLabel: {
    fontWeight: '700',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  speciesIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 42,
    height: 42,
  },
  rowBody: {
    flex: 1,
    gap: 3,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  sep: {
    height: spacing.sm,
  },
  pressed: {
    opacity: 0.78,
  },
});
