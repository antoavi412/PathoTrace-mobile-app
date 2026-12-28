import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EntryModal } from '@/components/ui/entry-modal';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import {
  collectCalendarEvents,
  formatShortDate,
  offsetDateKey,
  toDateKey,
} from '@/services/farm-data';
import type { FarmReminder } from '@/types/farm';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function eventColor(category: FarmReminder['category']): string {
  switch (category) {
    case 'vaccine':
      return colors.medium;
    case 'breeding':
      return colors.info;
    case 'camp':
      return colors.high;
    case 'payout':
      return colors.accent;
    default:
      return colors.primary;
  }
}

export default function CalendarScreen() {
  const { state, addReminder } = useFarmData();
  const { t } = useLanguage();

  const today = new Date();
  const todayKey = offsetDateKey(0);
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [addOpen, setAddOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FarmReminder['category']>('reminder');

  const events = useMemo(() => collectCalendarEvents(state), [state]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, FarmReminder[]>();
    for (const evt of events) {
      const arr = map.get(evt.date) ?? [];
      arr.push(evt);
      map.set(evt.date, arr);
    }
    return map;
  }, [events]);

  const daysGrid = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push(toDateKey(new Date(year, month, d)));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const selectedEvents = eventsByDate.get(selectedKey) ?? [];
  const monthLabel = cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  function saveReminder() {
    if (!title.trim()) return;
    addReminder({
      date: selectedKey,
      title: title.trim(),
      category,
    });
    setTitle('');
    setAddOpen(false);
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader
        title={t('calendarTitle')}
        subtitle="Vaccines, breeding, camps & payouts"
        right={
          <View style={styles.headerRight}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setAddOpen(true)}
              style={({ pressed }) => [styles.addIcon, pressed && styles.pressed]}>
              <Ionicons name="add" size={20} color={colors.textInverse} />
            </Pressable>
            <ProfileAvatarButton size={38} />
          </View>
        }
      />

      <Card style={styles.calendarCard}>
        <View style={styles.monthRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            style={styles.navBtn}>
            <Ionicons name="chevron-back" size={18} color={colors.text} />
          </Pressable>
          <AppText variant="subheading">{monthLabel}</AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={18} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {WEEKDAYS.map((w, idx) => (
            <View key={`${w}-${idx}`} style={styles.weekCell}>
              <AppText variant="tiny" color={colors.textMuted}>
                {w}
              </AppText>
            </View>
          ))}
        </View>

        <View style={styles.grid}>
          {daysGrid.map((dateKey, idx) => {
            if (!dateKey) {
              return <View key={`empty-${idx}`} style={styles.dayCell} />;
            }
            const dayNum = Number(dateKey.slice(8));
            const dayEvts = eventsByDate.get(dateKey) ?? [];
            const isSelected = dateKey === selectedKey;
            const isToday = dateKey === todayKey;

            return (
              <Pressable
                key={dateKey}
                accessibilityRole="button"
                onPress={() => setSelectedKey(dateKey)}
                style={[
                  styles.dayCell,
                  isSelected && styles.daySelected,
                  !isSelected && isToday && styles.dayToday,
                ]}>
                <AppText
                  variant="smallStrong"
                  color={isSelected ? colors.textInverse : isToday ? colors.primary : colors.text}>
                  {dayNum}
                </AppText>
                <View style={styles.dotRow}>
                  {dayEvts.slice(0, 3).map((evt) => (
                    <View
                      key={evt.id}
                      style={[
                        styles.dot,
                        { backgroundColor: isSelected ? colors.textInverse : eventColor(evt.category) },
                      ]}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.legend}>
          {[
            { label: t('eventVaccine'), color: colors.medium },
            { label: t('eventBreeding'), color: colors.info },
            { label: t('eventGovtCamp'), color: colors.high },
            { label: t('eventMilkPayout'), color: colors.accent },
          ].map((item) => (
            <View key={item.label} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: item.color }]} />
              <AppText variant="tiny" color={colors.textMuted}>
                {item.label}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <View style={styles.section}>
        <View style={styles.agendaHead}>
          <AppText variant="smallStrong" color={colors.textSecondary}>
            {formatShortDate(selectedKey)}
          </AppText>
          <Pressable onPress={() => setAddOpen(true)}>
            <AppText variant="caption" color={colors.primary} style={styles.addLink}>
              + {t('addReminder')}
            </AppText>
          </Pressable>
        </View>

        <Card padded={false} style={styles.agendaCard}>
          {selectedEvents.length === 0 ? (
            <AppText variant="small" color={colors.textMuted} style={styles.emptyPad}>
              {t('noEventsOnDay')}
            </AppText>
          ) : (
            selectedEvents.map((evt, idx) => (
              <View key={evt.id} style={[styles.agendaRow, idx > 0 && styles.divider]}>
                <View style={[styles.agendaBar, { backgroundColor: eventColor(evt.category) }]} />
                <View style={styles.flex1}>
                  <AppText variant="smallStrong">{evt.title}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {evt.animalTag ? `${evt.animalTag}` : evt.category.toUpperCase()}
                    {evt.notes ? ` · ${evt.notes}` : ''}
                  </AppText>
                </View>
              </View>
            ))
          )}
        </Card>
      </View>

      <EntryModal
        visible={addOpen}
        title={t('addReminder')}
        subtitle={formatShortDate(selectedKey)}
        onClose={() => setAddOpen(false)}>
        <TextField
          label="Title"
          value={title}
          onChangeText={setTitle}
          placeholder="Call vet for deworming"
          required
        />
        <View style={styles.catRow}>
          {(['reminder', 'vaccine', 'breeding', 'payout'] as const).map((cat) => (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              style={[styles.catPill, category === cat && styles.catActive]}>
              <AppText variant="tiny" color={category === cat ? colors.textInverse : colors.text}>
                {cat.toUpperCase()}
              </AppText>
            </Pressable>
          ))}
        </View>
        <Button label="Save reminder" onPress={saveReminder} fullWidth />
      </EntryModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  addIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarCard: {
    gap: spacing.md,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    gap: 2,
  },
  daySelected: {
    backgroundColor: colors.primary,
  },
  dayToday: {
    backgroundColor: colors.accentSoft,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 2,
    height: 6,
    alignItems: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  section: {
    gap: spacing.sm,
  },
  agendaHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addLink: {
    fontWeight: '700',
  },
  agendaCard: {
    paddingHorizontal: spacing.md,
  },
  agendaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  agendaBar: {
    width: 4,
    height: 28,
    borderRadius: 2,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  flex1: {
    flex: 1,
    gap: 2,
  },
  emptyPad: {
    paddingVertical: spacing.xl,
    textAlign: 'center',
  },
  catRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  catPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  catActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pressed: {
    opacity: 0.78,
  },
});
