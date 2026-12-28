import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AiDisclaimer, NoticeBanner } from '@/components/ui/notice-banner';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { LoadingState } from '@/components/ui/states';
import { colors, radius, spacing } from '@/constants/theme';
import { CowPicker } from '@/features/assessments/cow-picker';
import { useSubmitAssessment } from '@/features/assessments/use-assessments';
import { useFarmCows } from '@/features/farm/use-farm-cows';
import { useLanguage } from '@/features/language/language-context';
import type { AssessmentInput, Cow } from '@/types';
import { getErrorMessage } from '@/utils/errors';
import {
  ASSESSMENT_NUMERIC_RULES,
  assessmentRuleUnit,
  hasErrors,
  parseNumericInput,
  validateAssessmentForm,
  type FieldErrors,
} from '@/utils/validation';

const emptyValues: Record<string, string> = {
  milkYieldLiters: '',
  somaticCellCount: '',
  milkTemperatureC: '',
  daysInMilk: '',
  lactationNumber: '',
};

function defaultsFor(cow: Cow | undefined): Record<string, string> {
  if (!cow) return emptyValues;
  return {
    ...emptyValues,
    daysInMilk: cow.daysInMilk !== undefined ? String(cow.daysInMilk) : '',
    lactationNumber: cow.lactationNumber !== undefined ? String(cow.lactationNumber) : '',
  };
}

export default function NewAssessmentScreen() {
  const params = useLocalSearchParams<{ cowId?: string }>();
  const presetCowId = Array.isArray(params.cowId) ? params.cowId[0] : params.cowId;
  const { cows, loaded } = useFarmCows();
  const { t } = useLanguage();

  if (!loaded) {
    return (
      <Screen>
        <AppHeader title={t('assessmentRequestTitle')} showBack />
        <LoadingState message={t('loadingHerdRecords')} />
      </Screen>
    );
  }

  return <AssessmentForm key={presetCowId ?? 'new'} cows={cows} presetCowId={presetCowId} />;
}

function AssessmentForm({
  cows,
  presetCowId,
}: {
  cows: Cow[];
  presetCowId?: string;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const submit = useSubmitAssessment();
  const presetCow = presetCowId
    ? cows.find((cow) => cow.id === presetCowId || cow.tagId === presetCowId)
    : undefined;

  const [selectedCowId, setSelectedCowId] = useState<string | undefined>(presetCow?.id);
  const [values, setValues] = useState<Record<string, string>>(() => defaultsFor(presetCow));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const selectedCow = cows.find((cow) => cow.id === selectedCowId);

  function applyCowDefaults(cow: Cow) {
    setValues((current) => ({
      ...current,
      daysInMilk: cow.daysInMilk !== undefined ? String(cow.daysInMilk) : current.daysInMilk,
      lactationNumber:
        cow.lactationNumber !== undefined && current.lactationNumber === ''
          ? String(cow.lactationNumber)
          : current.lactationNumber,
    }));
  }

  function handleSelectCow(cow: Cow) {
    setSelectedCowId(cow.id);
    applyCowDefaults(cow);
    setErrors((current) => {
      const next = { ...current };
      delete next.cowId;
      return next;
    });
  }

  async function handleSubmit() {
    setServerError(null);
    const validationErrors = validateAssessmentForm(selectedCowId, values, t);
    setErrors(validationErrors);
    if (hasErrors(validationErrors) || !selectedCowId) return;

    const input: AssessmentInput = {
      cowId: selectedCowId,
      milkYieldLiters: parseNumericInput(values.milkYieldLiters) as number,
      somaticCellCount: parseNumericInput(values.somaticCellCount) as number,
      milkTemperatureC: parseNumericInput(values.milkTemperatureC) as number,
      daysInMilk: parseNumericInput(values.daysInMilk) as number,
      lactationNumber: parseNumericInput(values.lactationNumber) as number,
    };

    try {
      const assessment = await submit.mutateAsync(input);
      router.replace({ pathname: '/assessment/[id]', params: { id: assessment.id } });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  }

  return (
    <Screen scroll>
      <AppHeader
        title={t('assessmentRequestTitle')}
        subtitle={t('assessmentRequestSubtitle')}
        showBack
      />

      <Card style={styles.formCard}>
        <View style={styles.sectionHeader}>
          <View style={styles.step}>
            <AppText variant="tiny" color={colors.textInverse}>
              1
            </AppText>
          </View>
          <View style={styles.sectionTitle}>
            <AppText variant="subheading">{t('selectAnimal')}</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {t('selectAnimalDesc')}
            </AppText>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('selectAnimal')}
          onPress={() => setPickerOpen(true)}
          style={({ pressed }) => [
            styles.selector,
            errors.cowId ? styles.selectorError : null,
            pressed && styles.pressed,
          ]}>
          <View style={styles.selectorIcon}>
            <Ionicons name="paw-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.selectorText}>
            {selectedCow ? (
              <>
                <AppText variant="bodyStrong">
                  {selectedCow.tagId}
                  {selectedCow.name ? ` · ${selectedCow.name}` : ''}
                </AppText>
                <AppText variant="small" color={colors.textSecondary}>
                  {selectedCow.breed}
                </AppText>
              </>
            ) : (
              <>
                <AppText variant="bodyStrong" color={colors.textSecondary}>
                  {t('chooseCow')}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {t('tagOrName')}
                </AppText>
              </>
            )}
          </View>
          <Ionicons name="chevron-down" size={20} color={colors.textMuted} />
        </Pressable>
        {errors.cowId ? (
          <AppText variant="small" color={colors.high}>
            {errors.cowId}
          </AppText>
        ) : null}
      </Card>

      <Card style={styles.formCard}>
        <View style={styles.sectionHeader}>
          <View style={styles.step}>
            <AppText variant="tiny" color={colors.textInverse}>
              2
            </AppText>
          </View>
          <View style={styles.sectionTitle}>
            <AppText variant="subheading">{t('assessmentInputs')}</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {t('assessmentInputsDesc')}
            </AppText>
          </View>
        </View>

        {ASSESSMENT_NUMERIC_RULES.map((rule) => {
          const unit = assessmentRuleUnit(rule, t);
          return (
            <TextField
              key={rule.key}
              label={t(rule.labelKey)}
              value={values[rule.key]}
              onChangeText={(text) =>
                setValues((current) => ({ ...current, [rule.key]: text }))
              }
              placeholder={t('enterValue')}
              keyboardType={rule.key === 'somaticCellCount' ? 'number-pad' : 'decimal-pad'}
              hint={
                unit
                  ? `${unit} · ${t('allowedLabel')} ${rule.min.toLocaleString('en-GB')}–${rule.max.toLocaleString('en-GB')}`
                  : `${t('allowedLabel')} ${rule.min}–${rule.max}`
              }
              error={errors[rule.key]}
              required
            />
          );
        })}
      </Card>

      <View style={styles.notes}>
        <AiDisclaimer />
        <NoticeBanner
          message={t('noModelConnectedNotice')}
          tone="warning"
        />
        {serverError ? (
          <NoticeBanner title={t('assessmentNotSubmitted')} message={serverError} tone="danger" />
        ) : null}
      </View>

      <Button
        label={t('requestAssessment')}
        icon="pulse-outline"
        size="lg"
        fullWidth
        loading={submit.isPending}
        onPress={() => void handleSubmit()}
      />

      <AppText variant="caption" color={colors.textMuted} center style={styles.footnote}>
        {t('assessmentFootnote')}
      </AppText>

      <CowPicker
        visible={pickerOpen}
        cows={cows}
        selectedId={selectedCowId}
        onSelect={handleSelectCow}
        onClose={() => setPickerOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  formCard: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  step: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  sectionTitle: {
    flex: 1,
    gap: 2,
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  selectorError: {
    borderColor: colors.high,
  },
  selectorIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorText: {
    flex: 1,
    gap: 2,
  },
  pressed: {
    opacity: 0.75,
  },
  notes: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  footnote: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
});
