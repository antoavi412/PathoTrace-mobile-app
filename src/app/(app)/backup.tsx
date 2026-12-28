import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { NoticeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { colors, spacing } from '@/constants/theme';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import { copyToClipboard, readClipboard, readFileAsText, shareTextFile } from '@/services/export';
import {
  backupFileName,
  parseFarmBackup,
  serializeFarmBackup,
} from '@/services/farm-backup';
import type { FarmState } from '@/types/farm';

type PendingAction =
  | { kind: 'restore'; state: FarmState }
  | { kind: 'clear' }
  | { kind: 'sample' }
  | null;

export default function BackupScreen() {
  const { state, restoreState, clearSampleData, completeOnboarding } = useFarmData();
  const { t, language } = useLanguage();
  const [pasteValue, setPasteValue] = useState('');
  const [busy, setBusy] = useState<null | 'share' | 'copy' | 'file' | 'paste'>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(
    null
  );
  const [pending, setPending] = useState<PendingAction>(null);

  async function handleShareBackup() {
    setMessage(null);
    setBusy('share');
    try {
      await shareTextFile(
        backupFileName(),
        serializeFarmBackup(state),
        'application/json',
        t('backupExportTitle')
      );
    } catch {
      setMessage({ tone: 'danger', text: t('backupExportError') });
    } finally {
      setBusy(null);
    }
  }

  async function handleCopyBackup() {
    setMessage(null);
    setBusy('copy');
    try {
      await copyToClipboard(serializeFarmBackup(state));
      setMessage({ tone: 'success', text: t('backupCopied') });
    } catch {
      setMessage({ tone: 'danger', text: t('backupExportError') });
    } finally {
      setBusy(null);
    }
  }

  async function handlePickFile() {
    setMessage(null);
    setBusy('file');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const raw = await readFileAsText(result.assets[0].uri);
      const parsed = parseFarmBackup(raw, language);
      setPasteValue(raw);
      setPending({ kind: 'restore', state: parsed });
    } catch (error) {
      setMessage({
        tone: 'danger',
        text: error instanceof Error && error.message ? error.message : t('restoreError'),
      });
    } finally {
      setBusy(null);
    }
  }

  async function handlePasteClipboard() {
    setMessage(null);
    setBusy('paste');
    try {
      const text = await readClipboard();
      if (text) setPasteValue(text);
    } catch {
      setMessage({ tone: 'danger', text: t('restoreError') });
    } finally {
      setBusy(null);
    }
  }

  function handlePasteRestore() {
    setMessage(null);
    if (!pasteValue.trim()) {
      setMessage({ tone: 'danger', text: t('backupEmptyPaste') });
      return;
    }
    try {
      const parsed = parseFarmBackup(pasteValue, language);
      setPending({ kind: 'restore', state: parsed });
    } catch (error) {
      setMessage({
        tone: 'danger',
        text: error instanceof Error && error.message ? error.message : t('restoreError'),
      });
    }
  }

  function handleConfirm() {
    if (!pending) return;
    if (pending.kind === 'restore') {
      restoreState(pending.state);
      setMessage({ tone: 'success', text: t('restoreSuccess') });
      setPasteValue('');
    } else if (pending.kind === 'clear') {
      clearSampleData();
      setMessage({ tone: 'success', text: t('clearedSuccess') });
    } else if (pending.kind === 'sample') {
      completeOnboarding('sample');
    }
    setPending(null);
  }

  const confirmTitle =
    pending?.kind === 'restore'
      ? t('restoreConfirmTitle')
      : pending?.kind === 'clear'
        ? t('clearAllConfirmTitle')
        : t('clearSampleTitle');
  const confirmMessage =
    pending?.kind === 'restore'
      ? t('restoreConfirmMessage')
      : pending?.kind === 'clear'
        ? t('clearAllConfirmMessage')
        : t('clearSampleMessage');
  const confirmLabel =
    pending?.kind === 'restore'
      ? t('restoreAction')
      : pending?.kind === 'clear'
        ? t('clearAllData')
        : t('loadSampleFarm');

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader title={t('backupTitle')} subtitle={t('backupSubtitle')} showBack />

      {message ? <NoticeBanner message={message.text} tone={message.tone} /> : null}

      <Card style={styles.card}>
        <AppText variant="subheading">{t('backupExportTitle')}</AppText>
        <AppText variant="small" color={colors.textSecondary}>
          {t('backupExportDesc')}
        </AppText>
        <View style={styles.summaryGrid}>
          <SummaryPill value={state.animals.length} label={t('animalsCount')} />
          <SummaryPill value={state.milkEntries.length} label={t('milkEntriesCount')} />
          <SummaryPill value={state.payments.length} label={t('paymentsCount')} />
          <SummaryPill value={state.reminders.length} label={t('remindersCount')} />
        </View>
        <Button
          label={t('shareBackup')}
          icon="share-outline"
          loading={busy === 'share'}
          disabled={busy !== null}
          onPress={() => void handleShareBackup()}
          fullWidth
        />
        <Button
          label={t('copyBackupJson')}
          icon="copy-outline"
          variant="secondary"
          loading={busy === 'copy'}
          disabled={busy !== null}
          onPress={() => void handleCopyBackup()}
          fullWidth
        />
      </Card>

      <Card style={styles.card}>
        <AppText variant="subheading">{t('backupRestoreTitle')}</AppText>
        <AppText variant="small" color={colors.textSecondary}>
          {t('backupRestoreDesc')}
        </AppText>
        <Button
          label={t('restoreFromFile')}
          icon="folder-open-outline"
          variant="secondary"
          loading={busy === 'file'}
          disabled={busy !== null}
          onPress={() => void handlePickFile()}
          fullWidth
        />
        <TextField
          label={t('pasteBackupJson')}
          value={pasteValue}
          onChangeText={setPasteValue}
          placeholder={t('pasteBackupPlaceholder')}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
          style={styles.jsonInput}
        />
        <View style={styles.row}>
          <Button
            label={t('pasteFromClipboard')}
            icon="clipboard-outline"
            variant="ghost"
            size="sm"
            loading={busy === 'paste'}
            disabled={busy !== null}
            onPress={() => void handlePasteClipboard()}
            style={styles.flex1}
          />
          <Button
            label={t('restoreAction')}
            size="sm"
            onPress={handlePasteRestore}
            style={styles.flex1}
          />
        </View>
      </Card>

      <Card style={styles.card}>
        <AppText variant="subheading">
          {state.isSampleData ? t('backupSampleTitle') : t('backupDangerTitle')}
        </AppText>
        {state.isSampleData ? (
          <>
            <AppText variant="small" color={colors.textSecondary}>
              {t('sampleFarmDesc')}
            </AppText>
            <Button
              label={t('clearSampleDataAction')}
              icon="sparkles-outline"
              variant="danger"
              onPress={() => setPending({ kind: 'clear' })}
              fullWidth
            />
          </>
        ) : (
          <>
            <AppText variant="small" color={colors.textSecondary}>
              {t('backupClearDesc')}
            </AppText>
            <Button
              label={t('clearAllData')}
              icon="trash-outline"
              variant="danger"
              onPress={() => setPending({ kind: 'clear' })}
              fullWidth
            />
          </>
        )}
        <Button
          label={t('loadSampleFarm')}
          icon="leaf-outline"
          variant="secondary"
          onPress={() => setPending({ kind: 'sample' })}
          fullWidth
        />
        <AppText variant="caption" color={colors.textMuted}>
          {t('loadSampleDesc')}
        </AppText>
      </Card>

      <ConfirmDialog
        visible={pending !== null}
        title={confirmTitle}
        message={confirmMessage}
        confirmLabel={confirmLabel}
        cancelLabel={t('cancel')}
        destructive={pending?.kind !== 'sample'}
        onCancel={() => setPending(null)}
        onConfirm={handleConfirm}
      />
    </Screen>
  );
}

function SummaryPill({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.pill}>
      <AppText variant="smallStrong" color={colors.primary}>
        {value}
      </AppText>
      <AppText variant="tiny" color={colors.textSecondary}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.huge,
    gap: spacing.md,
  },
  card: {
    gap: spacing.sm,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  pill: {
    flexGrow: 1,
    flexBasis: '22%',
    backgroundColor: colors.surfaceMuted,
    borderRadius: spacing.sm,
    padding: spacing.sm,
    gap: 1,
  },
  jsonInput: {
    minHeight: 100,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
});
