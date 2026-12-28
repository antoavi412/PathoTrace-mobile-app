import type { AppLanguage } from '@/constants/i18n';
import type {
  FarmAnimal,
  FarmReminder,
  FarmState,
  GovtAlertItem,
  MilkEntry,
  VetHospital,
} from '@/types/farm';

export const GESTATION_DAYS = 283;
export const DRY_OFF_DAYS_BEFORE_CALVING = 60;
export const PREGNANCY_CHECK_DAYS = 60;

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses a YYYY-MM-DD key at local noon, avoiding UTC off-by-one issues. */
export function parseDateKey(dateKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isValidDateKey(value: string): boolean {
  return parseDateKey(value) !== null;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const date = parseDateKey(dateKey) ?? new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function daysBetweenDateKeys(fromKey: string, toKey: string): number {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  if (!from || !to) return 0;
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

export function expectedCalvingFromAi(aiDate: string): string | undefined {
  if (!isValidDateKey(aiDate)) return undefined;
  return addDaysToDateKey(aiDate, GESTATION_DAYS);
}

export function dryOffDateFromCalving(expectedCalvingDate: string): string | undefined {
  if (!isValidDateKey(expectedCalvingDate)) return undefined;
  return addDaysToDateKey(expectedCalvingDate, -DRY_OFF_DAYS_BEFORE_CALVING);
}

export type DueTiming = 'overdue' | 'today' | 'soon' | 'upcoming';

export function getDueTiming(dateKey: string, todayKey: string = offsetDateKey(0)): {
  timing: DueTiming;
  days: number;
} {
  const days = daysBetweenDateKeys(todayKey, dateKey);
  if (days < 0) return { timing: 'overdue', days };
  if (days === 0) return { timing: 'today', days };
  if (days <= 3) return { timing: 'soon', days };
  return { timing: 'upcoming', days };
}

export function currentMonthKey(): string {
  return offsetDateKey(0).slice(0, 7);
}

export function monthKeyOf(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yearText, monthText] = monthKey.split('-');
  const base = new Date(Number(yearText) || 2026, (Number(monthText) || 1) - 1 + delta, 1);
  return toDateKey(base).slice(0, 7);
}

export function formatMonthLabel(monthKey: string, language: AppLanguage = 'en'): string {
  const [yearText, monthText] = monthKey.split('-');
  const date = new Date(Number(yearText) || 2026, (Number(monthText) || 1) - 1, 1);
  return date.toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export function offsetDateKey(daysFromToday: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  return toDateKey(d);
}

export function formatRupee(value: number): string {
  const rounded = Math.round(value);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function formatAgeLabel(ageMonths: number, yrsUnit = 'yrs'): string {
  const years = Math.floor(ageMonths / 12);
  const months = ageMonths % 12;
  if (years === 0) return `${months} mo`;
  if (months === 0) return `${years} ${yrsUnit}`;
  return `${years}y ${months}m`;
}

export function buildMilkSeries(
  entries: MilkEntry[],
  days: number,
  animalId?: string
): { date: string; label: string; am: number; pm: number; total: number }[] {
  const result: { date: string; label: string; am: number; pm: number; total: number }[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const key = offsetDateKey(-i);
    const dayRows = entries.filter(
      (e) => e.date === key && (!animalId || e.animalId === animalId)
    );
    const am = dayRows.filter((e) => e.session === 'am').reduce((sum, r) => sum + r.litres, 0);
    const pm = dayRows.filter((e) => e.session === 'pm').reduce((sum, r) => sum + r.litres, 0);
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const label =
      days <= 7
        ? d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3)
        : String(d.getDate());
    result.push({
      date: key,
      label,
      am: Math.round(am * 10) / 10,
      pm: Math.round(pm * 10) / 10,
      total: Math.round((am + pm) * 10) / 10,
    });
  }
  return result;
}

export function buildQualitySeries(
  entries: MilkEntry[],
  days = 7,
  animalId?: string
): { date: string; label: string; fat: number; snf: number }[] {
  const rows: { date: string; label: string; fat: number; snf: number }[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const key = offsetDateKey(-i);
    const filtered = entries.filter(
      (e) => e.date === key && (!animalId || e.animalId === animalId)
    );
    if (filtered.length === 0) continue;
    const avgFat = filtered.reduce((sum, r) => sum + r.fat, 0) / filtered.length;
    const avgSnf = filtered.reduce((sum, r) => sum + r.snf, 0) / filtered.length;
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    rows.push({
      date: key,
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3),
      fat: Math.round(avgFat * 10) / 10,
      snf: Math.round(avgSnf * 10) / 10,
    });
  }
  return rows;
}

export const INITIAL_ANIMALS: FarmAnimal[] = [
  {
    id: 'an-001',
    earTag: 'TN-ER-0412',
    name: 'Lakshmi',
    species: 'cow',
    breed: 'HF Cross',
    ageMonths: 48,
    sex: 'female',
    calvingCount: 2,
    status: 'milking',
    notes: 'High yielder. Responds well to green fodder and mineral mixture.',
    createdAt: offsetDateKey(-400),
  },
  {
    id: 'an-002',
    earTag: 'TN-ER-0418',
    name: 'Ponni',
    species: 'cow',
    breed: 'Jersey',
    ageMonths: 39,
    sex: 'female',
    calvingCount: 2,
    status: 'attention',
    notes: 'Slight drop in evening feed intake yesterday. Watch closely.',
    createdAt: offsetDateKey(-360),
  },
  {
    id: 'an-003',
    earTag: 'TN-ER-0501',
    name: 'Kaveri',
    species: 'buffalo',
    breed: 'Murrah',
    ageMonths: 56,
    sex: 'female',
    calvingCount: 3,
    status: 'milking',
    notes: 'Consistent 7.1% fat milk at Modakkurichi collection centre.',
    createdAt: offsetDateKey(-520),
  },
  {
    id: 'an-004',
    earTag: 'TN-ER-0509',
    name: 'Mullai',
    species: 'cow',
    breed: 'Kangayam Cross',
    ageMonths: 34,
    sex: 'female',
    calvingCount: 1,
    status: 'pregnant',
    notes: 'Pregnancy check positive. Keep dry 60 days before calving.',
    createdAt: offsetDateKey(-290),
  },
  {
    id: 'an-005',
    earTag: 'TN-ER-0522',
    name: 'Selvi',
    species: 'buffalo',
    breed: 'Graded Murrah',
    ageMonths: 62,
    sex: 'female',
    calvingCount: 3,
    status: 'dry',
    notes: 'Dry period nutrition started.',
    createdAt: offsetDateKey(-610),
  },
  {
    id: 'an-006',
    earTag: 'TN-ER-0530',
    name: 'Velli',
    species: 'cow',
    breed: 'HF Cross',
    ageMonths: 28,
    sex: 'female',
    calvingCount: 1,
    status: 'milking',
    notes: 'First lactation progressing steadily.',
    createdAt: offsetDateKey(-210),
  },
];

function seedMilkEntries(): MilkEntry[] {
  const rows: MilkEntry[] = [];
  const profile: { id: string; am: number; pm: number; fat: number; snf: number }[] = [
    { id: 'an-001', am: 8.2, pm: 6.4, fat: 4.3, snf: 8.6 },
    { id: 'an-002', am: 5.1, pm: 3.8, fat: 4.6, snf: 8.7 },
    { id: 'an-003', am: 4.6, pm: 3.9, fat: 7.0, snf: 9.2 },
    { id: 'an-006', am: 6.4, pm: 5.1, fat: 4.1, snf: 8.5 },
  ];

  for (let i = 0; i <= 13; i += 1) {
    const date = offsetDateKey(-i);
    const wave = ((i % 4) - 1.5) * 0.25;
    for (const p of profile) {
      const dip = p.id === 'an-002' && i <= 1 ? -0.9 : 0;
      rows.push({
        id: `milk-${p.id}-${date}-pm`,
        animalId: p.id,
        date,
        session: 'pm',
        litres: Math.max(1.5, Math.round((p.pm + wave * 0.8 + dip * 0.5) * 10) / 10),
        fat: Math.round((p.fat + 0.1 + ((i % 3) - 1) * 0.1) * 10) / 10,
        snf: Math.round((p.snf + ((i % 2) - 0.5) * 0.1) * 10) / 10,
        createdAt: `${date}T17:45:00.000Z`,
      });
      rows.push({
        id: `milk-${p.id}-${date}-am`,
        animalId: p.id,
        date,
        session: 'am',
        litres: Math.max(2, Math.round((p.am + wave + dip * 0.5) * 10) / 10),
        fat: Math.round((p.fat + ((i % 3) - 1) * 0.1) * 10) / 10,
        snf: Math.round((p.snf + ((i % 2) - 0.5) * 0.1) * 10) / 10,
        createdAt: `${date}T06:30:00.000Z`,
      });
    }
  }
  return rows;
}

export const INITIAL_GOVT_ALERTS: GovtAlertItem[] = [
  {
    id: 'gov-1',
    category: 'camp',
    title: 'Free FMD vaccination camp',
    titleTa: 'இலவச கோமாரி தடுப்பூசி முகாம்',
    summary: 'State Animal Husbandry Dept camp at Modakkurichi Panchayat Office, 7:00 AM – 12:00 PM.',
    summaryTa: 'கால்நடை பராமரிப்புத் துறை முகாம்: மொடக்குறிச்சி ஊராட்சி அலுவலகம், காலை 7 – மதியம் 12.',
    date: offsetDateKey(3),
    area: 'Modakkurichi, Erode',
    source: 'TN Animal Husbandry Dept',
  },
  {
    id: 'gov-2',
    category: 'outbreak',
    title: 'FMD advisory within 8 km',
    titleTa: '8 கி.மீ. அருகில் கோமாரி எச்சரிக்கை',
    summary: 'Two suspected cases reported near Kodumudi. Limit cattle movement and check hooves daily.',
    summaryTa: 'கொடுமுடி பகுதியில் 2 சந்தேக வழக்குகள். மாடுகளை வெளியே கொண்டு செல்வதை தவிர்க்கவும்.',
    date: offsetDateKey(-1),
    area: 'Kodumudi, Erode',
    source: 'District Disease Control',
  },
  {
    id: 'gov-3',
    category: 'subsidy',
    title: '50% subsidy on chaff cutters',
    titleTa: 'தீவனம் நறுக்கும் இயந்திரத்திற்கு 50% மானியம்',
    summary: 'Apply with farmer ID, bank passbook, and ration card before month-end.',
    summaryTa: 'விவசாயி அடையாள அட்டை, வங்கி கணக்கு மற்றும் ரேஷன் அட்டையுடன் விண்ணப்பிக்கவும்.',
    date: offsetDateKey(10),
    area: 'Erode District',
    source: 'TN Dairy Development',
  },
];

export const INITIAL_VET_HOSPITALS: VetHospital[] = [
  {
    id: 'vet-1',
    name: 'Govt Veterinary Dispensary, Modakkurichi',
    nameTa: 'அரசு கால்நடை மருந்தகம், மொடக்குறிச்சி',
    kind: 'Govt',
    distanceKm: 2.4,
    openHours: '8:00 AM – 2:00 PM',
    phone: '04242281108',
    address: 'Main Road, Modakkurichi, Erode 638104',
    latitude: 11.2584,
    longitude: 77.7819,
  },
  {
    id: 'vet-2',
    name: 'District Veterinary Polyclinic, Erode',
    nameTa: 'மாவட்ட கால்நடை பல்துறை மருத்துவமனை, ஈரோடு',
    kind: 'Govt',
    distanceKm: 9.8,
    openHours: '24 hrs emergency',
    phone: '04242264522',
    address: 'Sathy Road, Erode 638003',
    latitude: 11.341,
    longitude: 77.7172,
  },
  {
    id: 'vet-3',
    name: 'Kongu Cattle Care Clinic',
    nameTa: 'கொங்கு கால்நடை மருத்துவமனை',
    kind: 'Private',
    distanceKm: 4.1,
    openHours: '7:00 AM – 9:00 PM',
    phone: '9842211234',
    address: 'Kodumudi Bypass, Erode',
    latitude: 11.245,
    longitude: 77.768,
  },
];

export function createEmptyFarmState(
  meta: { farmerVillage?: string; farmerPhone?: string } = {}
): FarmState {
  return {
    farmerVillage: meta.farmerVillage?.trim() || 'Tamil Nadu',
    farmerPhone: meta.farmerPhone?.trim() || '',
    govtAlertsEnabled: true,
    notificationsEnabled: false,
    isSampleData: false,
    onboardingComplete: true,
    animals: [],
    milkEntries: [],
    payments: [],
    vaccinations: [],
    healthLogs: [],
    breeding: [],
    feeds: [],
    trades: [],
    govtAlerts: INITIAL_GOVT_ALERTS,
    vetHospitals: INITIAL_VET_HOSPITALS,
    reminders: [],
    assessments: [],
  };
}

export function createInitialFarmState(): FarmState {
  return {
    farmerVillage: 'Modakkurichi, Erode',
    farmerPhone: '+91 98422 51024',
    govtAlertsEnabled: true,
    notificationsEnabled: false,
    isSampleData: true,
    onboardingComplete: true,
    animals: INITIAL_ANIMALS,
    milkEntries: seedMilkEntries(),
    payments: [
      {
        id: 'pay-1',
        date: offsetDateKey(-3),
        periodLabel: '10-day society slip',
        litres: 392,
        ratePerLitre: 46,
        amount: 18032,
        source: 'slip',
      },
      {
        id: 'pay-2',
        date: offsetDateKey(-13),
        periodLabel: '10-day society slip',
        litres: 378,
        ratePerLitre: 45,
        amount: 17010,
        source: 'sms',
      },
      {
        id: 'pay-3',
        date: offsetDateKey(-23),
        periodLabel: '10-day society slip',
        litres: 365,
        ratePerLitre: 45,
        amount: 16425,
        source: 'passbook',
      },
    ],
    vaccinations: [
      {
        id: 'vac-1',
        animalId: 'an-001',
        vaccine: 'FMD (Foot & Mouth)',
        date: offsetDateKey(-172),
        nextDueDate: offsetDateKey(8),
        notes: 'Govt camp free dose',
      },
      {
        id: 'vac-2',
        animalId: 'an-002',
        vaccine: 'HS (Hemorrhagic Septicemia)',
        date: offsetDateKey(-360),
        nextDueDate: offsetDateKey(2),
        notes: 'Due before monsoon',
      },
      {
        id: 'vac-3',
        animalId: 'an-003',
        vaccine: 'BQ (Black Quarter)',
        date: offsetDateKey(-120),
        nextDueDate: offsetDateKey(60),
      },
    ],
    healthLogs: [
      {
        id: 'hl-1',
        animalId: 'an-002',
        date: offsetDateKey(-1),
        symptoms: 'Mild drop in feed intake, restless evening',
        illness: 'Suspected early udder warmth',
        medicine: 'Electrolyte + Udder balm',
        injectionDate: offsetDateKey(-1),
        vetFee: 450,
        behaviorChange: 'Chewing less than usual after evening milking',
      },
      {
        id: 'hl-2',
        animalId: 'an-001',
        date: offsetDateKey(-18),
        symptoms: 'Routine post-lactation check',
        illness: 'Healthy',
        medicine: 'Mineral tonic',
        vetFee: 250,
      },
    ],
    breeding: [
      {
        id: 'br-1',
        animalId: 'an-004',
        heatDate: offsetDateKey(-128),
        inseminationDate: offsetDateKey(-127),
        bullOrSemenId: 'TN-KG-4402',
        pregnancyCheck: 'positive',
        pregnancyDate: offsetDateKey(-67),
        expectedCalvingDate: offsetDateKey(153),
      },
      {
        id: 'br-2',
        animalId: 'an-001',
        heatDate: offsetDateKey(-21),
        inseminationDate: offsetDateKey(-20),
        bullOrSemenId: 'HF-X-8821',
        pregnancyCheck: 'pending',
        expectedCalvingDate: offsetDateKey(260),
      },
    ],
    feeds: [
      {
        id: 'fd-1',
        date: offsetDateKey(-2),
        type: 'Cattle pellet feed',
        quantity: 200,
        unit: 'kg',
        cost: 5600,
      },
      {
        id: 'fd-2',
        date: offsetDateKey(-6),
        type: 'Dry paddy straw',
        quantity: 40,
        unit: 'bundles',
        cost: 3200,
      },
      {
        id: 'fd-3',
        date: offsetDateKey(-11),
        type: 'Mineral mixture & cottonseed',
        quantity: 50,
        unit: 'kg',
        cost: 2950,
      },
    ],
    trades: [
      {
        id: 'tr-1',
        date: offsetDateKey(-42),
        kind: 'buy',
        earTag: 'TN-ER-0530',
        species: 'cow',
        breed: 'HF Cross',
        price: 62000,
        partyName: 'Senthil Kumar (Perundurai)',
        notes: 'First lactation cow bought at cattle shandy',
      },
      {
        id: 'tr-2',
        date: offsetDateKey(-78),
        kind: 'sell',
        earTag: 'TN-ER-0388',
        species: 'cow',
        breed: 'Jersey Cross',
        price: 28000,
        partyName: 'Murugan Dairy (Kodumudi)',
      },
    ],
    govtAlerts: INITIAL_GOVT_ALERTS,
    vetHospitals: INITIAL_VET_HOSPITALS,
    assessments: [],
    reminders: [
      {
        id: 'rem-1',
        date: offsetDateKey(0),
        title: 'Check Ponni evening feed & udder warmth',
        category: 'reminder',
        animalTag: 'TN-ER-0418',
      },
      {
        id: 'rem-2',
        date: offsetDateKey(7),
        title: 'Aavin society 10-day milk payout',
        category: 'payout',
      },
    ],
  };
}

export function normalizeFarmState(value: unknown): FarmState | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Partial<FarmState>;
  if (!Array.isArray(raw.animals)) return null;
  const initial = createInitialFarmState();

  return {
    farmerVillage:
      typeof raw.farmerVillage === 'string' ? raw.farmerVillage : initial.farmerVillage,
    farmerPhone: typeof raw.farmerPhone === 'string' ? raw.farmerPhone : initial.farmerPhone,
    govtAlertsEnabled:
      typeof raw.govtAlertsEnabled === 'boolean'
        ? raw.govtAlertsEnabled
        : initial.govtAlertsEnabled,
    notificationsEnabled:
      typeof raw.notificationsEnabled === 'boolean' ? raw.notificationsEnabled : false,
    isSampleData: typeof raw.isSampleData === 'boolean' ? raw.isSampleData : false,
    onboardingComplete:
      typeof raw.onboardingComplete === 'boolean' ? raw.onboardingComplete : true,
    animals: raw.animals,
    milkEntries: Array.isArray(raw.milkEntries) ? raw.milkEntries : [],
    payments: Array.isArray(raw.payments) ? raw.payments : [],
    vaccinations: Array.isArray(raw.vaccinations) ? raw.vaccinations : [],
    healthLogs: Array.isArray(raw.healthLogs) ? raw.healthLogs : [],
    breeding: Array.isArray(raw.breeding) ? raw.breeding : [],
    feeds: Array.isArray(raw.feeds) ? raw.feeds : [],
    trades: Array.isArray(raw.trades) ? raw.trades : [],
    govtAlerts: Array.isArray(raw.govtAlerts) ? raw.govtAlerts : [],
    vetHospitals: Array.isArray(raw.vetHospitals) ? raw.vetHospitals : [],
    reminders: Array.isArray(raw.reminders) ? raw.reminders : [],
    assessments: Array.isArray(raw.assessments) ? raw.assessments : [],
  };
}

export function collectCalendarEvents(state: FarmState): FarmReminder[] {
  const events: FarmReminder[] = [...state.reminders];
  const tagMap = new Map(state.animals.map((a) => [a.id, a.earTag]));

  for (const v of state.vaccinations) {
    events.push({
      id: `evt-vac-${v.id}`,
      date: v.nextDueDate,
      title: `${v.vaccine} due`,
      category: 'vaccine',
      animalTag: tagMap.get(v.animalId),
      notes: v.notes,
    });
  }

  for (const b of state.breeding) {
    if (b.calvingDate) continue;
    if (b.expectedCalvingDate && b.pregnancyCheck !== 'negative') {
      events.push({
        id: `evt-calv-${b.id}`,
        date: b.expectedCalvingDate,
        title: 'Expected calving',
        category: 'breeding',
        animalTag: tagMap.get(b.animalId),
      });
      if (b.pregnancyCheck === 'positive') {
        const dryOff = dryOffDateFromCalving(b.expectedCalvingDate);
        if (dryOff) {
          events.push({
            id: `evt-dry-${b.id}`,
            date: dryOff,
            title: 'Dry-off period begins',
            category: 'breeding',
            animalTag: tagMap.get(b.animalId),
            notes: 'Stop milking 60 days before calving',
          });
        }
      }
    }
    if (b.inseminationDate && b.pregnancyCheck === 'pending') {
      events.push({
        id: `evt-pd-${b.id}`,
        date: addDaysToDateKey(b.inseminationDate, PREGNANCY_CHECK_DAYS),
        title: 'Pregnancy check due',
        category: 'breeding',
        animalTag: tagMap.get(b.animalId),
      });
    }
  }

  for (const g of state.govtAlerts) {
    if (g.category === 'camp') {
      events.push({
        id: `evt-camp-${g.id}`,
        date: g.date,
        title: g.title,
        category: 'camp',
        notes: g.area,
      });
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

export interface DueEventsSummary {
  overdue: FarmReminder[];
  dueSoon: FarmReminder[];
}

/**
 * Returns overdue events (within the recent window) and events due within
 * `lookaheadDays`, used for in-app badges and the Home due-soon card.
 */
export function collectDueEvents(
  state: FarmState,
  todayKey: string = offsetDateKey(0),
  lookaheadDays = 7,
  overdueWindowDays = 30
): DueEventsSummary {
  const events = collectCalendarEvents(state);
  const overdueFloor = addDaysToDateKey(todayKey, -overdueWindowDays);
  const dueCeiling = addDaysToDateKey(todayKey, lookaheadDays);
  const overdue: FarmReminder[] = [];
  const dueSoon: FarmReminder[] = [];
  for (const evt of events) {
    if (evt.date < todayKey) {
      if (evt.date >= overdueFloor && evt.category !== 'camp') overdue.push(evt);
    } else if (evt.date <= dueCeiling) {
      dueSoon.push(evt);
    }
  }
  return { overdue, dueSoon };
}
