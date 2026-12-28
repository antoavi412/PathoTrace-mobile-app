import type { TranslationKey } from '@/constants/i18n';
import type { HealthAlert } from '@/types';
import type { FarmReminder } from '@/types/farm';

type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string;

/**
 * Derived calendar events store stable English titles in farm state so
 * persisted data stays language-neutral; localize them at render time.
 */
export function calendarEventTitle(event: FarmReminder, t: Translate): string {
  if (event.id.startsWith('evt-calv-')) return t('expectedCalving');
  if (event.id.startsWith('evt-dry-')) return t('dryOffPeriodBegins');
  if (event.id.startsWith('evt-pd-')) return t('pregnancyCheckDue');
  if (event.id.startsWith('evt-vac-')) {
    const name = event.title.endsWith(' due') ? event.title.slice(0, -4) : event.title;
    return t('vaccineDueTitle', { name });
  }
  return event.title;
}

export function calendarEventNotes(event: FarmReminder, t: Translate): string | undefined {
  if (event.id.startsWith('evt-dry-')) return t('dryOffHint');
  return event.notes;
}

export function localizeFarmAlert(
  alert: HealthAlert,
  t: Translate
): { title: string; message: string } {
  if (alert.id.startsWith('farm-alert-assessment-')) {
    const high = alert.category === 'high';
    return {
      title: t(high ? 'alertAssessmentHighTitle' : 'alertAssessmentMediumTitle'),
      message: t(high ? 'alertAssessmentHighMessage' : 'alertAssessmentMediumMessage', {
        tag: alert.cowTagId,
      }),
    };
  }
  if (alert.id.startsWith('farm-alert-health-')) {
    return { title: t('alertHealthFollowUpTitle'), message: alert.message };
  }
  if (alert.id.startsWith('farm-alert-attention-')) {
    return {
      title: t('alertAttentionTitle'),
      message: alert.message.replace(
        'Marked for attention in the herd list.',
        t('alertAttentionFallback')
      ),
    };
  }
  return { title: alert.title, message: alert.message };
}
