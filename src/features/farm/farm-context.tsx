import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { readValue, writeValue } from '@/database';
import { createInitialFarmState } from '@/services/farm-data';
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

const FARM_STATE_KEY = 'pathotrace_local_farm_v1';

interface FarmContextValue {
  state: FarmState;
  loaded: boolean;
  addAnimal: (animal: Omit<FarmAnimal, 'id' | 'createdAt'>) => void;
  addMilkEntry: (entry: Omit<MilkEntry, 'id' | 'createdAt'>) => void;
  addPayment: (entry: Omit<PaymentEntry, 'id'>) => void;
  addVaccination: (entry: Omit<VaccinationEntry, 'id'>) => void;
  addHealthLog: (entry: Omit<HealthLogEntry, 'id'>) => void;
  addBreeding: (entry: Omit<BreedingEntry, 'id'>) => void;
  addFeed: (entry: Omit<FeedEntry, 'id'>) => void;
  addTrade: (entry: Omit<TradeEntry, 'id'>) => void;
  addReminder: (entry: Omit<FarmReminder, 'id'>) => void;
  updateFarmerMeta: (patch: Partial<Pick<FarmState, 'farmerVillage' | 'farmerPhone' | 'govtAlertsEnabled'>>) => void;
}

const FarmContext = createContext<FarmContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export function FarmDataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<FarmState>(() => createInitialFarmState());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    readValue<FarmState>(FARM_STATE_KEY)
      .then((entry) => {
        if (!active) return;
        if (entry?.value && Array.isArray(entry.value.animals)) {
          setState(entry.value);
        }
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = useCallback((updater: (prev: FarmState) => FarmState) => {
    setState((prev) => {
      const next = updater(prev);
      writeValue(FARM_STATE_KEY, next).catch(() => undefined);
      return next;
    });
  }, []);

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

  const addPayment = useCallback(
    (entry: Omit<PaymentEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        payments: [{ ...entry, id: makeId('pay') }, ...prev.payments],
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

  const addBreeding = useCallback(
    (entry: Omit<BreedingEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        breeding: [{ ...entry, id: makeId('br') }, ...prev.breeding],
        animals:
          entry.pregnancyCheck === 'positive'
            ? prev.animals.map((a) =>
                a.id === entry.animalId ? { ...a, status: 'pregnant' } : a
              )
            : prev.animals,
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

  const addTrade = useCallback(
    (entry: Omit<TradeEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        trades: [{ ...entry, id: makeId('tr') }, ...prev.trades],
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

  const updateFarmerMeta = useCallback(
    (patch: Partial<Pick<FarmState, 'farmerVillage' | 'farmerPhone' | 'govtAlertsEnabled'>>) => {
      update((prev) => ({ ...prev, ...patch }));
    },
    [update]
  );

  const value = useMemo<FarmContextValue>(
    () => ({
      state,
      loaded,
      addAnimal,
      addMilkEntry,
      addPayment,
      addVaccination,
      addHealthLog,
      addBreeding,
      addFeed,
      addTrade,
      addReminder,
      updateFarmerMeta,
    }),
    [
      state,
      loaded,
      addAnimal,
      addMilkEntry,
      addPayment,
      addVaccination,
      addHealthLog,
      addBreeding,
      addFeed,
      addTrade,
      addReminder,
      updateFarmerMeta,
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
