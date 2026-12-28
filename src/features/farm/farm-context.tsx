import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { readValue, writeValue } from '@/database';
import { useAuth } from '@/features/auth/auth-context';
import {
  DRY_OFF_DAYS_BEFORE_CALVING,
  GESTATION_DAYS,
  addDaysToDateKey,
  createEmptyFarmState,
  createInitialFarmState,
  daysBetweenDateKeys,
  normalizeFarmState,
  offsetDateKey,
} from '@/services/farm-data';
import { deleteStoredPhoto } from '@/services/photos';
import type { Assessment } from '@/types';
import type {
  BreedingEntry,
  FarmAnimal,
  FarmReminder,
  FarmState,
  FeedEntry,
  HealthLogEntry,
  MilkEntry,
  PaymentEntry,
  TradeEntry,
  VaccinationEntry,
} from '@/types/farm';

const FARM_STATE_KEY_PREFIX = 'pathotrace_farm_state_v1';

// Farm notebooks are durable per-user data, not disposable cache: they are stored
// under an explicit unscoped key so they survive sign-out (which clears cache)
// and do not depend on the async cache-scope timing of the auth provider.
function farmStateKey(userId: string): string {
  return `${FARM_STATE_KEY_PREFIX}:${userId}`;
}

function collectPhotoUris(state: FarmState): string[] {
  const uris: string[] = [];
  for (const animal of state.animals) {
    if (animal.photoUri) uris.push(animal.photoUri);
  }
  for (const log of state.healthLogs) {
    if (log.photoUri) uris.push(log.photoUri);
  }
  return uris;
}

function cleanupReplacedPhotos(prev: FarmState, next: FarmState): void {
  const remaining = new Set(collectPhotoUris(next));
  for (const uri of collectPhotoUris(prev)) {
    if (!remaining.has(uri)) void deleteStoredPhoto(uri);
  }
}

type FarmerMetaPatch = Partial<
  Pick<
    FarmState,
    'farmerVillage' | 'farmerPhone' | 'govtAlertsEnabled' | 'notificationsEnabled'
  >
>;

type AnimalPatch = Partial<Omit<FarmAnimal, 'id' | 'createdAt'>>;
type MilkPatch = Partial<Omit<MilkEntry, 'id' | 'createdAt'>>;
type PaymentPatch = Partial<Omit<PaymentEntry, 'id'>>;
type VaccinationPatch = Partial<Omit<VaccinationEntry, 'id'>>;
type HealthLogPatch = Partial<Omit<HealthLogEntry, 'id'>>;
type BreedingPatch = Partial<Omit<BreedingEntry, 'id'>>;
type FeedPatch = Partial<Omit<FeedEntry, 'id'>>;
type TradePatch = Partial<Omit<TradeEntry, 'id'>>;
type ReminderPatch = Partial<Omit<FarmReminder, 'id'>>;

interface FarmContextValue {
  state: FarmState;
  loaded: boolean;
  addAnimal: (animal: Omit<FarmAnimal, 'id' | 'createdAt'>) => void;
  updateAnimal: (id: string, patch: AnimalPatch) => void;
  deleteAnimal: (id: string) => void;
  addMilkEntry: (entry: Omit<MilkEntry, 'id' | 'createdAt'>) => void;
  updateMilkEntry: (id: string, patch: MilkPatch) => void;
  deleteMilkEntry: (id: string) => void;
  addPayment: (entry: Omit<PaymentEntry, 'id'>) => void;
  updatePayment: (id: string, patch: PaymentPatch) => void;
  deletePayment: (id: string) => void;
  addVaccination: (entry: Omit<VaccinationEntry, 'id'>) => void;
  updateVaccination: (id: string, patch: VaccinationPatch) => void;
  deleteVaccination: (id: string) => void;
  addHealthLog: (entry: Omit<HealthLogEntry, 'id'>) => void;
  updateHealthLog: (id: string, patch: HealthLogPatch) => void;
  deleteHealthLog: (id: string) => void;
  addBreeding: (entry: Omit<BreedingEntry, 'id'>) => void;
  updateBreeding: (id: string, patch: BreedingPatch) => void;
  deleteBreeding: (id: string) => void;
  addFeed: (entry: Omit<FeedEntry, 'id'>) => void;
  updateFeed: (id: string, patch: FeedPatch) => void;
  deleteFeed: (id: string) => void;
  addTrade: (entry: Omit<TradeEntry, 'id'>) => void;
  updateTrade: (id: string, patch: TradePatch) => void;
  deleteTrade: (id: string) => void;
  addReminder: (entry: Omit<FarmReminder, 'id'>) => void;
  updateReminder: (id: string, patch: ReminderPatch) => void;
  deleteReminder: (id: string) => void;
  addAssessment: (assessment: Assessment) => void;
  deleteAssessment: (id: string) => void;
  updateFarmerMeta: (patch: FarmerMetaPatch) => void;
  completeOnboarding: (choice: 'sample' | 'empty') => void;
  clearSampleData: () => void;
  restoreState: (next: FarmState) => void;
}

const FarmContext = createContext<FarmContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function completeBreeding(entry: Omit<BreedingEntry, 'id'>): Omit<BreedingEntry, 'id'> {
  if (
    entry.inseminationDate &&
    !entry.expectedCalvingDate &&
    entry.pregnancyCheck !== 'negative'
  ) {
    return {
      ...entry,
      expectedCalvingDate: addDaysToDateKey(entry.inseminationDate, GESTATION_DAYS),
    };
  }
  return entry;
}

function applyBreedingToAnimals(
  animals: FarmAnimal[],
  entry: BreedingEntry,
  previous?: BreedingEntry
): FarmAnimal[] {
  const todayKey = offsetDateKey(0);
  return animals.map((animal) => {
    if (animal.id !== entry.animalId) return animal;
    const calvingCount =
      entry.calvingDate && !previous?.calvingDate
        ? animal.calvingCount + 1
        : animal.calvingCount;
    if (animal.status === 'attention') {
      return calvingCount !== animal.calvingCount ? { ...animal, calvingCount } : animal;
    }
    let status = animal.status;
    if (entry.calvingDate) {
      status = 'milking';
    } else if (entry.pregnancyCheck === 'positive') {
      if (entry.expectedCalvingDate) {
        const toCalving = daysBetweenDateKeys(todayKey, entry.expectedCalvingDate);
        status =
          toCalving <= DRY_OFF_DAYS_BEFORE_CALVING ? 'dry' : 'pregnant';
      } else {
        status = 'pregnant';
      }
    } else if (entry.pregnancyCheck === 'negative' && animal.status === 'pregnant') {
      status = 'milking';
    }
    if (status === animal.status && calvingCount === animal.calvingCount) return animal;
    return { ...animal, status, calvingCount };
  });
}

export function FarmDataProvider({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth();
  const userId = user?.id ?? null;
  const userRole = user?.role ?? null;
  const farmName = user?.farmName?.trim();
  const userPhone = user?.phone?.trim();
  const [state, setState] = useState<FarmState>(() => createInitialFarmState());
  const [loaded, setLoaded] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (status === 'loading') return;

    let active = true;

    if (!userId) {
      setState(createInitialFarmState());
      setLoaded(false);
      return () => {
        active = false;
      };
    }

    const key = farmStateKey(userId);
    setLoaded(false);

    readValue<FarmState>(key, false)
      .then((entry) => {
        if (!active) return;
        const normalized = normalizeFarmState(entry?.value);
        if (normalized) {
          setState(normalized);
        } else {
          const initial = createInitialFarmState();
          // First run for this account: keep sample records loaded behind a
          // one-time choice so the farmer can try the app or start empty.
          const seeded: FarmState = {
            ...initial,
            onboardingComplete: userRole === 'veterinarian',
            farmerVillage: farmName || initial.farmerVillage,
            farmerPhone: userPhone || initial.farmerPhone,
          };
          setState(seeded);
          writeValue(key, seeded, false).catch(() => undefined);
        }
        setLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setState(createInitialFarmState());
        setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [status, userId, userRole, farmName, userPhone]);

  const update = useCallback(
    (updater: (prev: FarmState) => FarmState) => {
      setState((prev) => {
        const next = updater(prev);
        if (userId) {
          writeValue(farmStateKey(userId), next, false).catch(() => undefined);
        }
        return next;
      });
    },
    [userId]
  );

  const addAnimal = useCallback(
    (animal: Omit<FarmAnimal, 'id' | 'createdAt'>) => {
      const created: FarmAnimal = {
        ...animal,
        id: makeId('an'),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      update((prev) => ({ ...prev, animals: [created, ...prev.animals] }));
    },
    [update]
  );

  const updateAnimal = useCallback(
    (id: string, patch: AnimalPatch) => {
      if (Object.prototype.hasOwnProperty.call(patch, 'photoUri')) {
        const previous = stateRef.current.animals.find((animal) => animal.id === id);
        if (previous?.photoUri && previous.photoUri !== patch.photoUri) {
          void deleteStoredPhoto(previous.photoUri);
        }
      }
      update((prev) => ({
        ...prev,
        animals: prev.animals.map((animal) =>
          animal.id === id ? { ...animal, ...patch, id: animal.id, createdAt: animal.createdAt } : animal
        ),
      }));
    },
    [update]
  );

  const deleteAnimal = useCallback(
    (id: string) => {
      const previous = stateRef.current;
      void deleteStoredPhoto(previous.animals.find((animal) => animal.id === id)?.photoUri);
      for (const log of previous.healthLogs) {
        if (log.animalId === id) void deleteStoredPhoto(log.photoUri);
      }
      update((prev) => ({
        ...prev,
        animals: prev.animals.filter((animal) => animal.id !== id),
        milkEntries: prev.milkEntries.filter((entry) => entry.animalId !== id),
        vaccinations: prev.vaccinations.filter((entry) => entry.animalId !== id),
        healthLogs: prev.healthLogs.filter((entry) => entry.animalId !== id),
        breeding: prev.breeding.filter((entry) => entry.animalId !== id),
        assessments: prev.assessments.filter((entry) => entry.cowId !== id),
      }));
    },
    [update]
  );

  const addMilkEntry = useCallback(
    (entry: Omit<MilkEntry, 'id' | 'createdAt'>) => {
      const created: MilkEntry = {
        ...entry,
        id: makeId('milk'),
        createdAt: new Date().toISOString(),
      };
      update((prev) => ({ ...prev, milkEntries: [created, ...prev.milkEntries] }));
    },
    [update]
  );

  const updateMilkEntry = useCallback(
    (id: string, patch: MilkPatch) => {
      update((prev) => ({
        ...prev,
        milkEntries: prev.milkEntries.map((entry) =>
          entry.id === id ? { ...entry, ...patch, id: entry.id, createdAt: entry.createdAt } : entry
        ),
      }));
    },
    [update]
  );

  const deleteMilkEntry = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        milkEntries: prev.milkEntries.filter((entry) => entry.id !== id),
      }));
    },
    [update]
  );

  const addPayment = useCallback(
    (entry: Omit<PaymentEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        payments: [{ ...entry, id: makeId('pay') }, ...prev.payments],
      }));
    },
    [update]
  );

  const updatePayment = useCallback(
    (id: string, patch: PaymentPatch) => {
      update((prev) => ({
        ...prev,
        payments: prev.payments.map((entry) =>
          entry.id === id ? { ...entry, ...patch, id: entry.id } : entry
        ),
      }));
    },
    [update]
  );

  const deletePayment = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        payments: prev.payments.filter((entry) => entry.id !== id),
      }));
    },
    [update]
  );

  const addVaccination = useCallback(
    (entry: Omit<VaccinationEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        vaccinations: [{ ...entry, id: makeId('vac') }, ...prev.vaccinations],
      }));
    },
    [update]
  );

  const updateVaccination = useCallback(
    (id: string, patch: VaccinationPatch) => {
      update((prev) => ({
        ...prev,
        vaccinations: prev.vaccinations.map((entry) =>
          entry.id === id ? { ...entry, ...patch, id: entry.id } : entry
        ),
      }));
    },
    [update]
  );

  const deleteVaccination = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        vaccinations: prev.vaccinations.filter((entry) => entry.id !== id),
      }));
    },
    [update]
  );

  const addHealthLog = useCallback(
    (entry: Omit<HealthLogEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        healthLogs: [{ ...entry, id: makeId('hl') }, ...prev.healthLogs],
        animals: entry.behaviorChange
          ? prev.animals.map((a) =>
              a.id === entry.animalId ? { ...a, status: 'attention' } : a
            )
          : prev.animals,
      }));
    },
    [update]
  );

  const updateHealthLog = useCallback(
    (id: string, patch: HealthLogPatch) => {
      if (Object.prototype.hasOwnProperty.call(patch, 'photoUri')) {
        const previous = stateRef.current.healthLogs.find((entry) => entry.id === id);
        if (previous?.photoUri && previous.photoUri !== patch.photoUri) {
          void deleteStoredPhoto(previous.photoUri);
        }
      }
      update((prev) => ({
        ...prev,
        healthLogs: prev.healthLogs.map((entry) =>
          entry.id === id ? { ...entry, ...patch, id: entry.id } : entry
        ),
      }));
    },
    [update]
  );

  const deleteHealthLog = useCallback(
    (id: string) => {
      const previous = stateRef.current.healthLogs.find((entry) => entry.id === id);
      void deleteStoredPhoto(previous?.photoUri);
      update((prev) => ({
        ...prev,
        healthLogs: prev.healthLogs.filter((entry) => entry.id !== id),
      }));
    },
    [update]
  );

  const addBreeding = useCallback(
    (entry: Omit<BreedingEntry, 'id'>) => {
      const completed = completeBreeding(entry);
      const created: BreedingEntry = { ...completed, id: makeId('br') };
      update((prev) => ({
        ...prev,
        breeding: [created, ...prev.breeding],
        animals: applyBreedingToAnimals(prev.animals, created),
      }));
    },
    [update]
  );

  const updateBreeding = useCallback(
    (id: string, patch: BreedingPatch) => {
      update((prev) => {
        const previous = prev.breeding.find((entry) => entry.id === id);
        if (!previous) return prev;
        const merged = completeBreeding({ ...previous, ...patch });
        const updated: BreedingEntry = { ...merged, id };
        return {
          ...prev,
          breeding: prev.breeding.map((entry) => (entry.id === id ? updated : entry)),
          animals: applyBreedingToAnimals(prev.animals, updated, previous),
        };
      });
    },
    [update]
  );

  const deleteBreeding = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        breeding: prev.breeding.filter((entry) => entry.id !== id),
      }));
    },
    [update]
  );

  const addFeed = useCallback(
    (entry: Omit<FeedEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        feeds: [{ ...entry, id: makeId('fd') }, ...prev.feeds],
      }));
    },
    [update]
  );

  const updateFeed = useCallback(
    (id: string, patch: FeedPatch) => {
      update((prev) => ({
        ...prev,
        feeds: prev.feeds.map((entry) =>
          entry.id === id ? { ...entry, ...patch, id: entry.id } : entry
        ),
      }));
    },
    [update]
  );

  const deleteFeed = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        feeds: prev.feeds.filter((entry) => entry.id !== id),
      }));
    },
    [update]
  );

  const addTrade = useCallback(
    (entry: Omit<TradeEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        trades: [{ ...entry, id: makeId('tr') }, ...prev.trades],
      }));
    },
    [update]
  );

  const updateTrade = useCallback(
    (id: string, patch: TradePatch) => {
      update((prev) => ({
        ...prev,
        trades: prev.trades.map((entry) =>
          entry.id === id ? { ...entry, ...patch, id: entry.id } : entry
        ),
      }));
    },
    [update]
  );

  const deleteTrade = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        trades: prev.trades.filter((entry) => entry.id !== id),
      }));
    },
    [update]
  );

  const addReminder = useCallback(
    (entry: Omit<FarmReminder, 'id'>) => {
      update((prev) => ({
        ...prev,
        reminders: [{ ...entry, id: makeId('rem') }, ...prev.reminders],
      }));
    },
    [update]
  );

  const updateReminder = useCallback(
    (id: string, patch: ReminderPatch) => {
      update((prev) => ({
        ...prev,
        reminders: prev.reminders.map((entry) =>
          entry.id === id ? { ...entry, ...patch, id: entry.id } : entry
        ),
      }));
    },
    [update]
  );

  const deleteReminder = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        reminders: prev.reminders.filter((entry) => entry.id !== id),
      }));
    },
    [update]
  );

  const addAssessment = useCallback(
    (assessment: Assessment) => {
      update((prev) => ({
        ...prev,
        assessments: [assessment, ...prev.assessments],
      }));
    },
    [update]
  );

  const deleteAssessment = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        assessments: prev.assessments.filter((entry) => entry.id !== id),
      }));
    },
    [update]
  );

  const updateFarmerMeta = useCallback(
    (patch: FarmerMetaPatch) => {
      update((prev) => ({ ...prev, ...patch }));
    },
    [update]
  );

  const completeOnboarding = useCallback(
    (choice: 'sample' | 'empty') => {
      update((prev) => {
        if (choice === 'sample') {
          if (prev.animals.length > 0) {
            return { ...prev, onboardingComplete: true, isSampleData: true };
          }
          const sample = createInitialFarmState();
          return {
            ...sample,
            farmerVillage: prev.farmerVillage || sample.farmerVillage,
            farmerPhone: prev.farmerPhone || sample.farmerPhone,
            govtAlertsEnabled: prev.govtAlertsEnabled,
            notificationsEnabled: prev.notificationsEnabled,
            onboardingComplete: true,
            isSampleData: true,
          };
        }
        const fresh = createEmptyFarmState({
          farmerVillage: prev.farmerVillage,
          farmerPhone: prev.farmerPhone,
        });
        return {
          ...fresh,
          govtAlertsEnabled: prev.govtAlertsEnabled,
          notificationsEnabled: prev.notificationsEnabled,
        };
      });
      if (choice === 'empty') {
        for (const uri of collectPhotoUris(stateRef.current)) void deleteStoredPhoto(uri);
      }
    },
    [update]
  );

  const clearSampleData = useCallback(() => {
    for (const uri of collectPhotoUris(stateRef.current)) void deleteStoredPhoto(uri);
    update((prev) => {
      const fresh = createEmptyFarmState({
        farmerVillage: prev.farmerVillage,
        farmerPhone: prev.farmerPhone,
      });
      return {
        ...fresh,
        govtAlertsEnabled: prev.govtAlertsEnabled,
        notificationsEnabled: prev.notificationsEnabled,
      };
    });
  }, [update]);

  const restoreState = useCallback(
    (next: FarmState) => {
      cleanupReplacedPhotos(stateRef.current, next);
      update(() => ({ ...next, onboardingComplete: true }));
    },
    [update]
  );

  const value = useMemo<FarmContextValue>(
    () => ({
      state,
      loaded,
      addAnimal,
      updateAnimal,
      deleteAnimal,
      addMilkEntry,
      updateMilkEntry,
      deleteMilkEntry,
      addPayment,
      updatePayment,
      deletePayment,
      addVaccination,
      updateVaccination,
      deleteVaccination,
      addHealthLog,
      updateHealthLog,
      deleteHealthLog,
      addBreeding,
      updateBreeding,
      deleteBreeding,
      addFeed,
      updateFeed,
      deleteFeed,
      addTrade,
      updateTrade,
      deleteTrade,
      addReminder,
      updateReminder,
      deleteReminder,
      addAssessment,
      deleteAssessment,
      updateFarmerMeta,
      completeOnboarding,
      clearSampleData,
      restoreState,
    }),
    [
      state,
      loaded,
      addAnimal,
      updateAnimal,
      deleteAnimal,
      addMilkEntry,
      updateMilkEntry,
      deleteMilkEntry,
      addPayment,
      updatePayment,
      deletePayment,
      addVaccination,
      updateVaccination,
      deleteVaccination,
      addHealthLog,
      updateHealthLog,
      deleteHealthLog,
      addBreeding,
      updateBreeding,
      deleteBreeding,
      addFeed,
      updateFeed,
      deleteFeed,
      addTrade,
      updateTrade,
      deleteTrade,
      addReminder,
      updateReminder,
      deleteReminder,
      addAssessment,
      deleteAssessment,
      updateFarmerMeta,
      completeOnboarding,
      clearSampleData,
      restoreState,
    ]
  );

  return <FarmContext.Provider value={value}>{children}</FarmContext.Provider>;
}

export function useFarmData(): FarmContextValue {
  const ctx = useContext(FarmContext);
  if (!ctx) {
    throw new Error('useFarmData must be used within FarmDataProvider');
  }
  return ctx;
}
