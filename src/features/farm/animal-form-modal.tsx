import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { EntryModal } from '@/components/ui/entry-modal';
import { PhotoPicker } from '@/components/ui/photo-picker';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';
import { deleteStoredPhoto } from '@/services/photos';
import type { AnimalSex, AnimalSpecies, AnimalStatus, FarmAnimal } from '@/types/farm';
import { useFarmData } from './farm-context';

const STATUS_OPTIONS: AnimalStatus[] = ['milking', 'pregnant', 'dry', 'attention'];

export function AnimalFormModal({
  visible,
  animal,
  onClose,
}: {
  visible: boolean;
  animal?: FarmAnimal;
  onClose: () => void;
}) {
  const { addAnimal, updateAnimal } = useFarmData();
  const { t } = useLanguage();

  const [earTag, setEarTag] = useState('');
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<AnimalSpecies>('cow');
  const [sex, setSex] = useState<AnimalSex>('female');
  const [breed, setBreed] = useState('HF Cross');
  const [ageYears, setAgeYears] = useState('3');
  const [calvings, setCalvings] = useState('1');
  const [status, setStatus] = useState<AnimalStatus>('milking');
  const [notes, setNotes] = useState('');
  const [photoUri, setPhotoUri] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const isEdit = Boolean(animal);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    if (animal) {
      setEarTag(animal.earTag);
      setName(animal.name ?? '');
      setSpecies(animal.species);
      setSex(animal.sex);
      setBreed(animal.breed);
      setAgeYears(String(Math.round((animal.ageMonths / 12) * 10) / 10));
      setCalvings(String(animal.calvingCount));
      setStatus(animal.status);
      setNotes(animal.notes ?? '');
      setPhotoUri(animal.photoUri);
    } else {
      setEarTag('');
      setName('');
      setSpecies('cow');
      setSex('female');
      setBreed('HF Cross');
      setAgeYears('3');
      setCalvings('1');
      setStatus('milking');
      setNotes('');
      setPhotoUri(undefined);
    }
  }, [visible, animal]);

  function handlePhotoChange(nextUri?: string) {
    if (photoUri && photoUri !== nextUri && photoUri !== animal?.photoUri) {
      void deleteStoredPhoto(photoUri);
    }
    setPhotoUri(nextUri);
  }

  function handleCancel() {
    if (photoUri && photoUri !== animal?.photoUri) {
      void deleteStoredPhoto(photoUri);
    }
    onClose();
  }

  function handleSave() {
    const tag = earTag.trim().toUpperCase();
    if (!tag) {
      setError(t('earTagRequired'));
      return;
    }
    const ageMonths = Math.max(1, Math.round((parseFloat(ageYears) || 3) * 12));
    const calvingCount = Math.max(0, parseInt(calvings, 10) || 0);
    const payload = {
      earTag: tag,
      name: name.trim() || undefined,
      species,
      sex,
      breed: breed.trim() || (species === 'cow' ? 'HF Cross' : 'Murrah'),
      ageMonths,
      calvingCount,
      status,
      notes: notes.trim() || undefined,
      photoUri,
    };
    if (animal) {
      updateAnimal(animal.id, payload);
    } else {
      addAnimal(payload);
    }
    onClose();
  }

  function statusLabel(value: AnimalStatus): string {
    switch (value) {
      case 'milking':
        return t('milking');
      case 'pregnant':
        return t('pregnant');
      case 'attention':
        return t('attention');
      default:
        return t('dry');
    }
  }

  return (
    <EntryModal
      visible={visible}
      title={isEdit ? t('editAnimal') : t('addAnimal')}
      subtitle={isEdit ? animal?.earTag : t('addAnimalSubtitle')}
      onClose={handleCancel}>
      {error ? (
        <AppText variant="small" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
      <PhotoPicker value={photoUri} onChange={handlePhotoChange} label={t('animalPhoto')} />
      <TextField
        label={t('earTagNumber')}
        value={earTag}
        onChangeText={setEarTag}
        placeholder="TN-ER-0550"
        autoCapitalize="characters"
        required
      />
      <TextField
        label={t('nameOptional')}
        value={name}
        onChangeText={setName}
        placeholder="Devi"
      />
      <View style={styles.toggleRow}>
        {(['cow', 'buffalo'] as AnimalSpecies[]).map((option) => (
          <Pressable
            key={option}
            onPress={() => {
              setSpecies(option);
              if (!breed.trim() || breed === 'HF Cross' || breed === 'Murrah') {
                setBreed(option === 'cow' ? 'HF Cross' : 'Murrah');
              }
            }}
            style={[styles.toggleBtn, species === option && styles.toggleActive]}>
            <AppText
              variant="smallStrong"
              color={species === option ? colors.textInverse : colors.text}>
              {option === 'cow' ? t('cow') : t('buffalo')}
            </AppText>
          </Pressable>
        ))}
      </View>
      <TextField
        label={t('breed')}
        value={breed}
        onChangeText={setBreed}
        placeholder="HF Cross / Jersey / Murrah"
      />
      <View style={styles.twoCol}>
        <View style={styles.col}>
          <TextField
            label={t('ageYears')}
            value={ageYears}
            onChangeText={setAgeYears}
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.col}>
          <TextField
            label={t('calvings')}
            value={calvings}
            onChangeText={setCalvings}
            keyboardType="number-pad"
          />
        </View>
      </View>
      <View style={styles.toggleRow}>
        {(['female', 'male'] as AnimalSex[]).map((option) => (
          <Pressable
            key={option}
            onPress={() => setSex(option)}
            style={[styles.toggleBtn, sex === option && styles.toggleActive]}>
            <AppText
              variant="caption"
              color={sex === option ? colors.textInverse : colors.text}>
              {option === 'female' ? t('female') : t('male')}
            </AppText>
          </Pressable>
        ))}
      </View>
      <View style={styles.toggleRow}>
        {STATUS_OPTIONS.map((option) => (
          <Pressable
            key={option}
            onPress={() => setStatus(option)}
            style={[styles.toggleBtn, status === option && styles.toggleActive]}>
            <AppText
              variant="caption"
              color={status === option ? colors.textInverse : colors.text}>
              {statusLabel(option)}
            </AppText>
          </Pressable>
        ))}
      </View>
      <TextField
        label={t('notes')}
        value={notes}
        onChangeText={setNotes}
        placeholder={t('notesPlaceholder')}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
        style={styles.notesInput}
      />
      <Button
        label={isEdit ? t('saveChanges') : t('saveAnimal')}
        onPress={handleSave}
        fullWidth
      />
    </EntryModal>
  );
}

const styles = StyleSheet.create({
  toggleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  toggleBtn: {
    flexGrow: 1,
    flexBasis: '22%',
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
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
  notesInput: {
    minHeight: 72,
  },
});
