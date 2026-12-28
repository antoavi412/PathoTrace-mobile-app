import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { translate, type AppLanguage, type TranslationKey } from '@/constants/i18n';
import {
  collectCalendarEvents,
  offsetDateKey,
  parseDateKey,
} from '@/services/farm-data';
import type { FarmState } from '@/types/farm';
import { calendarEventNotes, calendarEventTitle } from '@/utils/farm-events';

const CHANNEL_ID = 'farm-reminders';
const MAX_SCHEDULED = 40;

let handlerConfigured = false;

export function configureNotifications(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Notifications are unavailable on this platform/runtime.
  }
}

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined' | 'unavailable';

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') return 'unavailable';
  try {
    configureNotifications();
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) return 'granted';
    return settings.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    configureNotifications();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    if (!existing.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return Boolean(requested.granted);
  } catch {
    return false;
  }
}

export async function syncScheduledReminders(
  state: FarmState,
  permissionGranted: boolean,
  language: AppLanguage = 'en'
): Promise<void> {
  if (Platform.OS === 'web') return;
  const tr = (key: TranslationKey, params?: Record<string, string | number>) =>
    translate(language, key, params);
  try {
    configureNotifications();
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!permissionGranted || !state.notificationsEnabled) return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: tr('notificationChannelName'),
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: 'default',
      });
    }

    const todayKey = offsetDateKey(0);
    const now = Date.now();
    const events = collectCalendarEvents(state).filter((event) => event.date >= todayKey);

    let scheduled = 0;
    for (const event of events) {
      if (scheduled >= MAX_SCHEDULED) break;
      const date = parseDateKey(event.date);
      if (!date) continue;
      date.setHours(9, 0, 0, 0);
      // Skip today's events if the 9am reminder time has already passed so
      // reopening the app does not fire repeated notifications.
      if (date.getTime() <= now) continue;
      const bodyParts = [
        event.animalTag,
        calendarEventNotes(event, tr),
        tr('reminderWord'),
      ].filter(Boolean);
      await Notifications.scheduleNotificationAsync({
        content: {
          title: calendarEventTitle(event, tr),
          body: bodyParts.join(' · '),
          data: { eventId: event.id, date: event.date },
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
        },
      });
      scheduled += 1;
    }
  } catch {
    // Never break the app if the platform rejects notification scheduling.
  }
}
