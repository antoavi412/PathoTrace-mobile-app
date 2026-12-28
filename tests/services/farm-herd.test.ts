import { createInitialFarmState, normalizeFarmState } from '@/services/farm-data';
import {
  buildFarmAlerts,
  buildFarmAssessment,
  farmAnimalToCow,
} from '@/services/farm-herd';
import type { AssessmentInput } from '@/types';

const input: AssessmentInput = {
  cowId: 'an-001',
  milkYieldLiters: 12.5,
  somaticCellCount: 420000,
  milkTemperatureC: 38.6,
  daysInMilk: 140,
  lactationNumber: 2,
};

describe('farm herd bridge', () => {
  it('maps local farm animals to cow records using local ids', () => {
    const state = createInitialFarmState();
    const animal = state.animals.find((item) => item.id === 'an-002')!;
    const cow = farmAnimalToCow(animal, state.assessments);

    expect(cow.id).toBe('an-002');
    expect(cow.tagId).toBe(animal.earTag);
    expect(cow.riskStatus).toBe('high');
  });

  it('uses the latest local assessment as the cow risk status', () => {
    const state = createInitialFarmState();
    const animal = state.animals.find((item) => item.id === 'an-001')!;
    const assessment = buildFarmAssessment(animal, input, [], '2026-01-01T09:00:00.000Z', 'a-1');

    expect(assessment.cowId).toBe('an-001');
    expect(assessment.cowTagId).toBe(animal.earTag);
    expect(assessment.isDemonstration).toBe(true);

    const cow = farmAnimalToCow(animal, [assessment]);
    expect(cow.riskStatus).toBe(assessment.category);
    expect(cow.lastAssessmentId).toBe('a-1');
  });

  it('builds alerts linked to local animal and assessment ids', () => {
    const state = createInitialFarmState();
    const animal = state.animals.find((item) => item.id === 'an-003')!;
    const assessment = buildFarmAssessment(
      animal,
      { ...input, cowId: animal.id },
      [],
      '2026-01-02T09:00:00.000Z',
      'a-2'
    );
    const withAssessment = { ...state, assessments: [assessment] };
    const alerts = buildFarmAlerts(withAssessment, [`farm-alert-assessment-${assessment.id}`]);

    const healthAlert = alerts.find((alert) => alert.id === 'farm-alert-health-hl-1');
    expect(healthAlert?.cowId).toBe('an-002');

    const assessmentAlert = alerts.find(
      (alert) => alert.id === `farm-alert-assessment-${assessment.id}`
    );
    expect(assessmentAlert).toMatchObject({
      cowId: animal.id,
      cowTagId: animal.earTag,
      assessmentId: assessment.id,
      read: true,
    });
    expect(alerts.every((alert) => alert.cowId.startsWith('an-'))).toBe(true);
  });

  it('backfills assessments for farm notebooks saved before assessments existed', () => {
    const state = createInitialFarmState();
    const legacy = { ...state, assessments: undefined };
    const normalized = normalizeFarmState(legacy);

    expect(normalized?.animals).toHaveLength(state.animals.length);
    expect(normalized?.assessments).toEqual([]);
    expect(normalizeFarmState({ animals: 'nope' })).toBeNull();
  });
});
