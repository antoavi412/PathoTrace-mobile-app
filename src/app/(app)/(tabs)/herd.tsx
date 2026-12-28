import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { EntryModal } from '@/components/ui/entry-modal';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { Screen } from '@/components/ui/screen';
import { SearchBar } from '@/components/ui/search-bar';
import { EmptyState } from '@/components/ui/states';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import { formatAgeLabel, offsetDateKey } from '@/services/farm-data';
import type { AnimalSex, AnimalSpecies, AnimalStatus, FarmAnimal } from '@/types/farm';

type HerdFilter = 'all' | 'cow' | 'buffalo' | 'attention';

function statusMeta(status: AnimalStatus): { label: string; bg: string; fg: string } {
  switch (status) {
    case 'milking':
      return { label: 'Milking', bg: colors.lowSoft, fg: colors.low };
    case 'pregnant':
      return { label: 'Pregnant', bg: colors.infoSoft, fg: colors.info };
    case 'attention':
      return { label: 'Check', bg: colors.highSoft, fg: colors.high };
    default:
      return { label: 'Dry', bg: colors.surfaceMuted, fg: colors.textSecondary };
  }
}

export default function HerdScreen() {
  const router = useRouter();
  const { state, addAnimal } = useFarmData();
  const { t } = useLanguage();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<HerdFilter>('all');
  const [addOpen, setAddOpen] = useState(false);

  // Add Animal form
  const [earTag, setEarTag] = useState('');
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<AnimalSpecies>('cow');
  const [sex, setSex] = useState<AnimalSex>('female');
  const [breed, setBreed] = useState('HF Cross');
  const [ageYears, setAgeYears] = useState('3');
  const [calvings, setCalvings] = useState('1');
  const [status, setStatus] = useState<AnimalStatus>('milking');

  const todayKey = offsetDateKey(0);

  const milkByAnimalToday = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of state.milkEntries) {
      if (m.date === todayKey && m.animalId) {
        map.set(m.animalId, (map.get(m.animalId) ?? 0) + m.litres);
      }
    }
    return map;
  }, [state.milkEntries, todayKey]);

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

  function handleAddAnimal() {
    if (!earTag.trim()) return;
    addAnimal({
      earTag: earTag.trim().toUpperCase(),
      name: name.trim() || undefined,
      species,
      sex,
      breed: breed.trim() || (species === 'cow' ? 'HF Cross' : 'Murrah'),
      ageMonths: Math.max(1, Math.round((parseFloat(ageYears) || 3) * 12)),
      calvingCount: Math.max(0, parseInt(calvings, 10) || 0),
      status,
    });
    setEarTag('');
    setName('');
    setAddOpen(false);
  }

  function renderAnimal({ item }: { item: FarmAnimal }) {
    const meta = statusMeta(item.status);
    const litresToday = milkByAnimalToday.get(item.id) ?? 0;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.earTag} ${item.name ?? ''}`}
        onPress={() => router.push({ pathname: '/cow/[id]', params: { id: item.id } })}
        style={({ pressed }) => [styles.rowCard, pressed && styles.pressed]}>
        <View
          style={[
            styles.speciesIcon,
            { backgroundColor: item.species === 'buffalo' ? colors.infoSoft : colors.accentSoft },
          ]}>
          <MaterialCommunityIcons
            name="cow"
            size={22}
            color={item.species === 'buffalo' ? colors.info : colors.primary}
          />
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
        </View>

        <View style={styles.rowRight}>
          {litresToday > 0 ? (
            <AppText variant="smallStrong" color={colors.primary}>
              {litresToday.toFixed(1)} L
            </AppText>
          ) : null}
          <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
            <AppText variant="tiny" style={{ color: meta.fg }}>
              {meta.label}
            </AppText>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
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
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <AppHeader
              title={t('myHerd')}
              subtitle={`${state.animals.length} animals · tap any row for full records`}
              right={
                <View style={styles.headerRight}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setAddOpen(true)}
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

            <View style={styles.filters}>
              {(
                [
                  { id: 'all', label: t('all') },
                  { id: 'cow', label: t('cow') },
                  { id: 'buffalo', label: t('buffalo') },
                  { id: 'attention', label: t('attention') },
                ] as { id: HerdFilter; label: string }[]
              ).map((f) => (
                <Pressable
                  key={f.id}
                  accessibilityRole="button"
                  onPress={() => setFilter(f.id)}
                  style={[styles.filterPill, filter === f.id && styles.filterActive]}>
                  <AppText
                    variant="caption"
                    color={filter === f.id ? colors.textInverse : colors.textSecondary}
                    style={styles.filterText}>
                    {f.label}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="No animals found"
            message="Try clearing your search or tap Add to register a new animal."
            actionLabel={t('addAnimal')}
            onAction={() => setAddOpen(true)}
          />
        }
      />

      <EntryModal
        visible={addOpen}
        title={t('addAnimal')}
        subtitle="Ear tag, species, breed, age, and calvings"
        onClose={() => setAddOpen(false)}>
        <View style={styles.toggleRow}>
          <Pressable
            onPress={() => setSpecies('cow')}
            style={[styles.toggleBtn, species === 'cow' && styles.toggleActive]}>
            <AppText
              variant="smallStrong"
              color={species === 'cow' ? colors.textInverse : colors.text}>
              {t('cow')}
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setSpecies('buffalo')}
            style={[styles.toggleBtn, species === 'buffalo' && styles.toggleActive]}>
            <AppText
              variant="smallStrong"
              color={species === 'buffalo' ? colors.textInverse : colors.text}>
              {t('buffalo')}
            </AppText>
          </Pressable>
        </View>
        <TextField
          label="Ear tag number"
          value={earTag}
          onChangeText={setEarTag}
          placeholder="TN-ER-0550"
          autoCapitalize="characters"
          required
        />
        <TextField label="Name (optional)" value={name} onChangeText={setName} placeholder="Devi" />
        <TextField label="Breed" value={breed} onChangeText={setBreed} placeholder="HF Cross / Jersey / Murrah" />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField
              label="Age (years)"
              value={ageYears}
              onChangeText={setAgeYears}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.col}>
            <TextField
              label="Calvings"
              value={calvings}
              onChangeText={setCalvings}
              keyboardType="number-pad"
            />
          </View>
        </View>
        <View style={styles.toggleRow}>
          <Pressable
            onPress={() => setSex('female')}
            style={[styles.toggleBtn, sex === 'female' && styles.toggleActive]}>
            <AppText
              variant="caption"
              color={sex === 'female' ? colors.textInverse : colors.text}>
              Female
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setSex('male')}
            style={[styles.toggleBtn, sex === 'male' && styles.toggleActive]}>
            <AppText variant="caption" color={sex === 'male' ? colors.textInverse : colors.text}>
              Male
            </AppText>
          </Pressable>
        </View>
        <View style={styles.toggleRow}>
          {(['milking', 'pregnant', 'dry'] as AnimalStatus[]).map((st) => (
            <Pressable
              key={st}
              onPress={() => setStatus(st)}
              style={[styles.toggleBtn, status === st && styles.toggleActive]}>
              <AppText
                variant="caption"
                color={status === st ? colors.textInverse : colors.text}>
                {st.charAt(0).toUpperCase() + st.slice(1)}
              </AppText>
            </Pressable>
          ))}
        </View>
        <Button label="Save animal" onPress={handleAddAnimal} fullWidth />
      </EntryModal>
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
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  addLabel: {
    fontWeight: '700',
  },
  filters: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: 2,
  },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontWeight: '600',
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
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  sep: {
    height: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  col: {
    flex: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
