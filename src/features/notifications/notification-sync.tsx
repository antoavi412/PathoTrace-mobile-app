import { useEffect } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import {
  getNotificationPermissionState,
  syncScheduledReminders,
} from '@/services/notifications';

export function NotificationSync() {
  const { user } = useAuth();
  const { state, loaded } = useFarmData();
  const { language } = useLanguage();

  useEffect(() => {
    if (!loaded || !user) return;
    let active = true;
    void (async () => {
      const permission = await getNotificationPermissionState();
      if (!active) return;
      await syncScheduledReminders(state, permission === 'granted', language);
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    loaded,
    user?.id,
    language,
    state.notificationsEnabled,
    state.reminders,
    state.vaccinations,
    state.breeding,
    state.govtAlerts,
    state.animals,
  ]);

  return null;
}
