import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';
import { pickFarmPhoto, type PhotoSource } from '@/services/photos';
import { AppText } from './app-text';
import { Button } from './button';

export function PhotoPicker({
  value,
  onChange,
  label,
}: {
  value?: string;
  onChange: (uri?: string) => void;
  label?: string;
}) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState<PhotoSource | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick(source: PhotoSource) {
    setError(null);
    setBusy(source);
    try {
      const uri = await pickFarmPhoto(source);
      if (uri) {
        onChange(uri);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('Camera permission')) {
        setError(t('cameraPermissionError'));
      } else if (message.includes('Photo library permission')) {
        setError(t('libraryPermissionError'));
      } else {
        setError(t('photoError'));
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={styles.container}>
      <AppText variant="smallStrong">{label ?? t('photo')}</AppText>
      <View style={styles.row}>
        {value ? (
          <Image source={{ uri: value }} style={styles.preview} accessibilityLabel={t('photo')} />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={24} color={colors.textMuted} />
          </View>
        )}
        <View style={styles.actions}>
          <Button
            label={t('takePhoto')}
            icon="camera-outline"
            size="sm"
            variant="secondary"
            loading={busy === 'camera'}
            disabled={busy !== null}
            onPress={() => void pick('camera')}
          />
          <Button
            label={t('choosePhoto')}
            icon="images-outline"
            size="sm"
            variant="secondary"
            loading={busy === 'library'}
            disabled={busy !== null}
            onPress={() => void pick('library')}
          />
          {value ? (
            <Button
              label={t('removePhoto')}
              size="sm"
              variant="ghost"
              onPress={() => onChange(undefined)}
            />
          ) : null}
        </View>
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  preview: {
    width: 76,
    height: 76,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  placeholder: {
    width: 76,
    height: 76,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flex: 1,
    gap: spacing.xs,
  },
});
