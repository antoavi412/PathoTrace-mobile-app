import { translate, type AppLanguage, type TranslationKey } from '@/constants/i18n';
import { normalizeFarmState } from '@/services/farm-data';
import type { FarmState } from '@/types/farm';

export const FARM_BACKUP_APP = 'PathoTrace';
export const FARM_BACKUP_SCHEMA = 1;

export interface FarmBackupFile {
  app: typeof FARM_BACKUP_APP;
  schema: typeof FARM_BACKUP_SCHEMA;
  exportedAt: string;
  state: FarmState;
}

export function buildFarmBackup(state: FarmState): FarmBackupFile {
  return {
    app: FARM_BACKUP_APP,
    schema: FARM_BACKUP_SCHEMA,
    exportedAt: new Date().toISOString(),
    state,
  };
}

export function serializeFarmBackup(state: FarmState): string {
  return JSON.stringify(buildFarmBackup(state), null, 2);
}

export function parseFarmBackup(raw: string, language: AppLanguage = 'en'): FarmState {
  const tr = (key: TranslationKey) => translate(language, key);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(tr('backupInvalidJson'));
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(tr('backupNoRecords'));
  }
  const wrapper = parsed as { app?: unknown; schema?: unknown; state?: unknown };
  const candidate =
    wrapper.app === FARM_BACKUP_APP && wrapper.state ? wrapper.state : parsed;
  if (wrapper.app === FARM_BACKUP_APP && typeof wrapper.schema === 'number' && wrapper.schema > FARM_BACKUP_SCHEMA) {
    throw new Error(tr('backupNewerVersion'));
  }
  const normalized = normalizeFarmState(candidate);
  if (!normalized) {
    throw new Error(tr('backupNotFarm'));
  }
  return { ...normalized, onboardingComplete: true };
}

export function backupFileName(): string {
  return `pathotrace-backup-${new Date().toISOString().slice(0, 10)}.json`;
}
