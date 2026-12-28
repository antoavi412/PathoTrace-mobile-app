import { useMemo } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { farmAnimalsToCows } from '@/services/farm-herd';
import type { Cow } from '@/types';
import { useFarmData } from './farm-context';

export function useFarmCows(): { cows: Cow[]; loaded: boolean } {
  const { user } = useAuth();
  const { state, loaded } = useFarmData();

  const cows = useMemo(
    () => farmAnimalsToCows(state.animals, state.assessments, user),
    [state.animals, state.assessments, user]
  );

  return { cows, loaded };
}
