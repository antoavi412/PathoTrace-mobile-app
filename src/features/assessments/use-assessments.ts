import { useMutation } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useFarmData } from '@/features/farm/farm-context';
import { buildFarmAssessment } from '@/services/farm-herd';
import { localResource } from '@/services/resource';
import { ApiError, type AssessmentInput } from '@/types';
import { sortAssessmentsByDate } from '@/utils/risk';

export function useAssessments(cowId?: string) {
  const { state, loaded } = useFarmData();
  const assessments = useMemo(() => {
    const items = cowId
      ? state.assessments.filter((assessment) => assessment.cowId === cowId)
      : state.assessments;
    return sortAssessmentsByDate(items);
  }, [state.assessments, cowId]);

  return {
    data: loaded ? localResource(assessments) : undefined,
    isLoading: !loaded,
    isError: false,
    error: null as unknown,
    isRefetching: false,
    refetch: async () => undefined,
  };
}

export function useAssessment(id: string | undefined) {
  const { state, loaded } = useFarmData();
  const assessment = useMemo(
    () => (id ? state.assessments.find((item) => item.id === id) : undefined),
    [state.assessments, id]
  );
  const missing = loaded && !assessment;

  return {
    data: loaded && assessment ? localResource(assessment) : undefined,
    isLoading: !loaded,
    isError: missing,
    error: missing ? new ApiError('NOT_FOUND', 'Assessment not found.') : null,
    refetch: async () => undefined,
  };
}

export function useSubmitAssessment() {
  const { state, addAssessment } = useFarmData();

  return useMutation({
    mutationFn: async (input: AssessmentInput) => {
      const animal = state.animals.find((item) => item.id === input.cowId);
      if (!animal) {
        throw new ApiError('NOT_FOUND', 'Selected animal was not found in your herd.');
      }
      const assessment = buildFarmAssessment(animal, input, state.assessments);
      addAssessment(assessment);
      return assessment;
    },
  });
}
