import { translate, type TranslationKey } from '@/constants/i18n';
import type { AssessmentInput } from '@/types';

export type FieldErrors = Record<string, string>;
export type Translator = (
  key: TranslationKey,
  params?: Record<string, string | number>
) => string;

const defaultTranslator: Translator = (key, params) => translate('en', key, params);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateIdentifier(
  value: string,
  t: Translator = defaultTranslator
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return t('enterEmailOrUsername');
  if (trimmed.length < 3) return t('enterAtLeast3Chars');
  if (trimmed.includes('@') && !emailPattern.test(trimmed)) {
    return t('enterValidEmail');
  }
  return undefined;
}

export function validatePassword(
  value: string,
  t: Translator = defaultTranslator
): string | undefined {
  if (!value) return t('enterPassword');
  if (value.length < 6) return t('passwordAtLeast6');
  return undefined;
}

export function validateLoginForm(
  identifier: string,
  password: string,
  t: Translator = defaultTranslator
): FieldErrors {
  const errors: FieldErrors = {};
  const identifierError = validateIdentifier(identifier, t);
  const passwordError = validatePassword(password, t);
  if (identifierError) errors.identifier = identifierError;
  if (passwordError) errors.password = passwordError;
  return errors;
}

export function parseNumericInput(value: string): number | undefined {
  const normalized = value.replace(/,/g, '.').trim();
  if (!normalized) return undefined;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

interface NumericRule {
  key: keyof Omit<AssessmentInput, 'cowId'>;
  label: string;
  labelKey: TranslationKey;
  min: number;
  max: number;
  unit: string;
}

export const ASSESSMENT_NUMERIC_RULES: NumericRule[] = [
  {
    key: 'milkYieldLiters',
    label: 'Milk yield',
    labelKey: 'milkYield',
    min: 0,
    max: 100,
    unit: 'L/day',
  },
  {
    key: 'somaticCellCount',
    label: 'Somatic cell count',
    labelKey: 'somaticCellCount',
    min: 0,
    max: 10000000,
    unit: 'cells/mL',
  },
  {
    key: 'milkTemperatureC',
    label: 'Milk temperature',
    labelKey: 'milkTemperature',
    min: 20,
    max: 50,
    unit: '°C',
  },
  {
    key: 'daysInMilk',
    label: 'Days in milk',
    labelKey: 'daysInMilk',
    min: 0,
    max: 999,
    unit: 'days',
  },
  {
    key: 'lactationNumber',
    label: 'Lactation number',
    labelKey: 'lactationNumber',
    min: 1,
    max: 20,
    unit: '',
  },
];

export function assessmentRuleUnit(
  rule: Pick<NumericRule, 'unit'>,
  t: Translator = defaultTranslator
): string {
  return rule.unit === 'days' ? t('daysLabel') : rule.unit;
}

export function validateAssessmentForm(
  cowId: string | undefined,
  values: Record<string, string>,
  t: Translator = defaultTranslator
): FieldErrors {
  const errors: FieldErrors = {};

  if (!cowId) {
    errors.cowId = t('selectCowToAssess');
  }

  for (const rule of ASSESSMENT_NUMERIC_RULES) {
    const raw = values[rule.key] ?? '';
    const parsed = parseNumericInput(raw);
    const label = t(rule.labelKey);

    if (parsed === undefined) {
      errors[rule.key] = t('enterField', { field: label });
      continue;
    }

    if (parsed < rule.min || parsed > rule.max) {
      const range = `${rule.min.toLocaleString('en-GB')}–${rule.max.toLocaleString('en-GB')}`;
      const unit = assessmentRuleUnit(rule, t);
      errors[rule.key] = t('fieldRange', {
        field: label,
        range,
        unit: unit ? ` ${unit}` : '',
      });
    }
  }

  return errors;
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}
