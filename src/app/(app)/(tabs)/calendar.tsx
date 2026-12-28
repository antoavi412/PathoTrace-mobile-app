import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DueBadge } from '@/components/ui/due-badge';
import { EntryModal } from '@/components/ui/entry-modal';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { RowActions } from '@/components/ui/row-actions';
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
import { calendarEventNotes, calendarEventTitle } from '@/utils/farm-events';

const WEEKDAYS_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAYS_TA = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];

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
  const { state, addReminder, updateReminder, deleteReminder } = useFarmData();
  const { language, t } = useLanguage();
  const weekdays = language === 'ta' ? WEEKDAYS_TA : WEEKDAYS_EN;

  const today = new Date();
  const todayKey = offsetDateKey(0);
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<FarmReminder | null>(null);
  const [deleting, setDeleting] = useState<FarmReminder | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayKey);
  const [animalTag, setAnimalTag] = useState('');
  const [notes, setNotes] = useState('');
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

  function shiftMonth(delta: number) {
    const next = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
    setCursor(next);
    const isCurrentMonth =
      next.getFullYear() === today.getFullYear() && next.getMonth() === today.getMonth();
    setSelectedKey(isCurrentMonth ? todayKey : toDateKey(next));
  }

  function openAdd() {
    setEditing(null);
    setTitle('');
    setDate(selectedKey);
    setAnimalTag('');
    setNotes('');
    setCategory('reminder');
    setFormError(null);
    setAddOpen(true);
  }

  function openEdit(reminder: FarmReminder) {
    setEditing(reminder);
    setTitle(reminder.title);
    setDate(reminder.date);
    setAnimalTag(reminder.animalTag ?? '');
    setNotes(reminder.notes ?? '');
    setCategory(reminder.category);
    setFormError(null);
    setAddOpen(true);
  }

  function saveReminder() {
    if (!title.trim()) {
      setFormError(t('reminderTitleRequired'));
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      setFormError(t('dateInvalid'));
      return;
    }
    const payload = {
      date: date.trim(),
      title: title.trim(),
      category,
      animalTag: animalTag.trim() || undefined,
      notes: notes.trim() || undefined,
    };
    if (editing) {
      updateReminder(editing.id, payload);
    } else {
      addReminder(payload);
    }
    setTitle('');
    setEditing(null);
    setAddOpen(false);
  }

  function categoryLabel(cat: FarmReminder['category']): string {
    switch (cat) {
      case 'vaccine':
        return t('eventVaccine');
      case 'breeding':
        return t('eventBreeding');
      case 'camp':
        return t('eventGovtCamp');
      case 'payout':
        return t('eventMilkPayout');
      default:
        return t('eventReminder');
    }
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader
        title={t('calendarTitle')}
        subtitle={t('calendarSubtitle')}
        right={
          <View style={styles.headerRight}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('addReminder')}
              onPress={openAdd}
              hitSlop={4}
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
            accessibilityLabel={t('previousMonth')}
            hitSlop={4}
            onPress={() => shiftMonth(-1)}
            style={styles.navBtn}>
            <Ionicons name="chevron-back" size={18} color={colors.text} />
          </Pressable>
          <AppText variant="subheading">{monthLabel}</AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('nextMonth')}
            hitSlop={4}
            onPress={() => shiftMonth(1)}
            style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={18} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {weekdays.map((w, idx) => (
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
                accessibilityLabel={`${formatShortDate(dateKey)}${
                  dayEvts.length > 0 ? `, ${dayEvts.length}` : ''
                }`}
                accessibilityState={{ selected: isSelected }}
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
          <Pressable onPress={openAdd}>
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
            selectedEvents.map((evt, idx) => {
              const custom = state.reminders.find((r) => r.id === evt.id);
              return (
                <Pressable
                  key={evt.id}
                  accessibilityRole="button"
                  disabled={!custom}
                  onPress={() => {
                    if (custom) openEdit(custom);
                  }}
                  style={[styles.agendaRow, idx > 0 && styles.divider]}>
                  <View style={[styles.agendaBar, { backgroundColor: eventColor(evt.category) }]} />
                  <View style={styles.flex1}>
                    <AppText variant="smallStrong">{calendarEventTitle(evt, t)}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {evt.animalTag ? `${evt.animalTag}` : categoryLabel(evt.category).toUpperCase()}
                      {calendarEventNotes(evt, t) ? ` · ${calendarEventNotes(evt, t)}` : ''}
                    </AppText>
                  </View>
                  <DueBadge dateKey={evt.date} todayKey={todayKey} />
                  {custom ? (
                    <RowActions
                      editLabel={t('editReminder')}
                      deleteLabel={t('delete')}
                      onEdit={() => openEdit(custom)}
                      onDelete={() => setDeleting(custom)}
                    />
                  ) : null}
                </Pressable>
              );
            })
          )}
        </Card>
      </View>

      <EntryModal
        visible={addOpen}
        title={editing ? t('editReminder') : t('addReminder')}
        subtitle={formatShortDate(date || selectedKey)}
        onClose={() => {
          setAddOpen(false);
          setEditing(null);
        }}>
        {formError ? (
          <AppText variant="small" color={colors.danger}>
            {formError}
          </AppText>
        ) : null}
        <TextField
          label={t('reminderTitleLabel')}
          value={title}
          onChangeText={setTitle}
          placeholder={t('reminderPlaceholder')}
          required
        />
        <TextField
          label={t('dateLabel')}
          value={date}
          onChangeText={setDate}
          placeholder={todayKey}
          required
        />
        <AppText variant="smallStrong">{t('reminderCategory')}</AppText>
        <View style={styles.catRow}>
          {(
            [
              { id: 'reminder', label: t('eventReminder') },
              { id: 'vaccine', label: t('eventVaccine') },
              { id: 'breeding', label: t('eventBreeding') },
              { id: 'camp', label: t('eventGovtCamp') },
              { id: 'payout', label: t('eventMilkPayout') },
            ] as { id: FarmReminder['category']; label: string }[]
          ).map((cat) => (
            <Pressable
              key={cat.id}
              accessibilityRole="button"
              accessibilityState={{ selected: category === cat.id }}
              onPress={() => setCategory(cat.id)}
              style={[styles.catPill, category === cat.id && styles.catActive]}>
              <AppText
                variant="tiny"
                color={category === cat.id ? colors.textInverse : colors.text}>
                {cat.label}
              </AppText>
            </Pressable>
          ))}
        </View>
        <TextField
          label={t('animalTagOptional')}
          value={animalTag}
          onChangeText={setAnimalTag}
          placeholder="TN-ER-0542"
          autoCapitalize="characters"
        />
        <TextField
          label={t('reminderNotes')}
          value={notes}
          onChangeText={setNotes}
          placeholder={t('notesPlaceholder')}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
        <Button
          label={editing ? t('saveChanges') : t('saveReminder')}
          onPress={saveReminder}
          fullWidth
        />
      </EntryModal>

      <ConfirmDialog
        visible={deleting !== null}
        title={t('deleteRecordTitle')}
        message={t('deleteRecordMessage')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteReminder(deleting.id);
          setDeleting(null);
        }}
      />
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarCard: {
    gap: spacing.md,
    padding: spacing.md,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    gap: spacing.sm,
    paddingVertical: spacing.md,
    minHeight: 56,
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
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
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
