import type {
  Assessment,
  AssessmentInput,
  Cow,
  CowRiskStatus,
  HealthAlert,
  User,
} from '@/types';
import type { FarmAnimal, FarmState } from '@/types/farm';

function timeOf(value: string): number {
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function dateKeyToIso(dateKey: string): string {
  const parsed = new Date(`${dateKey}T09:00:00`);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export function latestAssessmentFor(
  animalId: string,
  assessments: Assessment[]
): Assessment | undefined {
  let latest: Assessment | undefined;
  for (const assessment of assessments) {
    if (assessment.cowId !== animalId) continue;
    if (!latest || timeOf(assessment.createdAt) > timeOf(latest.createdAt)) {
      latest = assessment;
    }
  }
  return latest;
}

export function farmAnimalToCow(
  animal: FarmAnimal,
  assessments: Assessment[],
  user?: User | null
): Cow {
  const latest = latestAssessmentFor(animal.id, assessments);
  const riskStatus: CowRiskStatus =
    animal.status === 'attention' ? 'high' : (latest?.category ?? 'unknown');

  return {
    id: animal.id,
    tagId: animal.earTag,
    name: animal.name,
    breed: animal.breed,
    ageMonths: animal.ageMonths,
    lactationNumber: animal.calvingCount > 0 ? animal.calvingCount : undefined,
    farmId: user?.farmId ?? 'local-farm',
    farmName: user?.farmName,
    riskStatus,
    lastAssessmentAt: latest?.createdAt,
    lastAssessmentId: latest?.id,
    notes: animal.notes,
  };
}

export function farmAnimalsToCows(
  animals: FarmAnimal[],
  assessments: Assessment[],
  user?: User | null
): Cow[] {
  return animals.map((animal) => farmAnimalToCow(animal, assessments, user));
}

export function buildFarmAssessment(
  animal: FarmAnimal,
  input: AssessmentInput,
  existingAssessments: Assessment[] = [],
  createdAt: string = new Date().toISOString(),
  id: string = `assessment-local-${Date.now()}-${Math.floor(Math.random() * 1000)}`
): Assessment {
  const latest = latestAssessmentFor(animal.id, existingAssessments);
  const category = animal.status === 'attention' ? 'high' : (latest?.category ?? 'medium');

  return {
    id,
    cowId: animal.id,
    cowTagId: animal.earTag,
    cowName: animal.name,
    category,
    createdAt,
    input: { ...input, cowId: animal.id },
    isDemonstration: true,
    note: "Local farm record. No ML model was used; the category comes from the animal's stored status, not a prediction.",
  };
}

export function buildFarmAlerts(state: FarmState, readIds: string[] = []): HealthAlert[] {
  const readSet = new Set(readIds);
  const animalById = new Map(state.animals.map((animal) => [animal.id, animal]));
  const alerts: HealthAlert[] = [];

  for (const assessment of state.assessments) {
    const animal = animalById.get(assessment.cowId);
    if (!animal || assessment.category === 'low') continue;
    const id = `farm-alert-assessment-${assessment.id}`;
    const label = assessment.category === 'high' ? 'High-risk' : 'Medium-risk';
    alerts.push({
      id,
      cowId: animal.id,
      cowTagId: animal.earTag,
      cowName: animal.name,
      category: assessment.category,
      severity: assessment.category,
      title: `${label} assessment recorded`,
      message:
        assessment.category === 'high'
          ? `${label} assessment recorded for ${animal.earTag}. Review the record and consider a veterinary examination.`
          : `${label} assessment recorded for ${animal.earTag}. Monitor the animal and review the record.`,
      createdAt: assessment.createdAt,
      read: readSet.has(id),
      assessmentId: assessment.id,
    });
  }

  for (const animal of state.animals) {
    if (animal.status !== 'attention') continue;
    const logs = state.healthLogs
      .filter((log) => log.animalId === animal.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const latestLog = logs[0];
    const id = latestLog ? `farm-alert-health-${latestLog.id}` : `farm-alert-attention-${animal.id}`;
    const detail = latestLog
      ? [latestLog.symptoms, latestLog.behaviorChange].filter(Boolean).join(' · ')
      : (animal.notes ?? 'Marked for attention in the herd list.');

    alerts.push({
      id,
      cowId: animal.id,
      cowTagId: animal.earTag,
      cowName: animal.name,
      category: 'high',
      severity: 'high',
      title: latestLog ? 'Health follow-up recorded' : 'Animal needs attention',
      message: `${animal.earTag}${animal.name ? ` (${animal.name})` : ''}: ${detail}`,
      createdAt: latestLog ? dateKeyToIso(latestLog.date) : dateKeyToIso(animal.createdAt),
      read: readSet.has(id),
    });
  }

  return alerts.sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt));
}
