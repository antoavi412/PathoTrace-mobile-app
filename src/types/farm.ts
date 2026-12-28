import type { AppLanguage } from '@/constants/i18n';
import type { Assessment } from './index';

export type AnimalSpecies = 'cow' | 'buffalo';
export type AnimalSex = 'female' | 'male';
export type AnimalStatus = 'milking' | 'pregnant' | 'dry' | 'attention';

export interface LocalFarmerAccount {
  id: string;
  name: string;
  phone: string;
  email: string;
  village: string;
  language: AppLanguage;
  password: string;
}

export interface FarmAnimal {
  id: string;
  earTag: string;
  name?: string;
  species: AnimalSpecies;
  breed: string;
  ageMonths: number;
  sex: AnimalSex;
  calvingCount: number;
  status: AnimalStatus;
  notes?: string;
  photoUri?: string;
  createdAt: string;
}

export interface MilkEntry {
  id: string;
  animalId?: string;
  date: string; // YYYY-MM-DD
  session: 'am' | 'pm';
  litres: number;
  fat: number;
  snf: number;
  createdAt: string;
}

export interface PaymentEntry {
  id: string;
  date: string; // YYYY-MM-DD
  periodLabel: string;
  litres: number;
  ratePerLitre: number;
  amount: number;
  source: 'slip' | 'passbook' | 'sms';
}

export interface VaccinationEntry {
  id: string;
  animalId: string;
  vaccine: string;
  date: string; // YYYY-MM-DD
  nextDueDate: string; // YYYY-MM-DD
  notes?: string;
}

export interface HealthLogEntry {
  id: string;
  animalId: string;
  date: string; // YYYY-MM-DD
  symptoms: string;
  illness: string;
  medicine: string;
  injectionDate?: string; // YYYY-MM-DD
  vetFee: number;
  behaviorChange?: string;
  photoUri?: string;
}

export interface BreedingEntry {
  id: string;
  animalId: string;
  heatDate: string; // YYYY-MM-DD
  inseminationDate?: string; // YYYY-MM-DD
  bullOrSemenId?: string;
  pregnancyCheck?: 'pending' | 'positive' | 'negative';
  pregnancyDate?: string; // YYYY-MM-DD
  expectedCalvingDate?: string; // YYYY-MM-DD
  calvingDate?: string; // YYYY-MM-DD
}

export interface FeedEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: string;
  quantity: number;
  unit: string;
  cost: number;
}

export interface TradeEntry {
  id: string;
  date: string; // YYYY-MM-DD
  kind: 'buy' | 'sell';
  earTag: string;
  species: AnimalSpecies;
  breed: string;
  price: number;
  partyName: string;
  notes?: string;
}

export interface GovtAlertItem {
  id: string;
  category: 'outbreak' | 'camp' | 'subsidy';
  title: string;
  titleTa: string;
  summary: string;
  summaryTa: string;
  date: string; // YYYY-MM-DD
  area: string;
  source: string;
}

export interface VetHospital {
  id: string;
  name: string;
  nameTa: string;
  kind: 'Govt' | 'Private';
  distanceKm: number;
  openHours: string;
  phone: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface FarmReminder {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: 'payout' | 'vaccine' | 'breeding' | 'camp' | 'reminder';
  animalTag?: string;
  notes?: string;
}

export interface FarmState {
  farmerVillage: string;
  farmerPhone: string;
  govtAlertsEnabled: boolean;
  notificationsEnabled: boolean;
  isSampleData: boolean;
  onboardingComplete: boolean;
  animals: FarmAnimal[];
  milkEntries: MilkEntry[];
  payments: PaymentEntry[];
  vaccinations: VaccinationEntry[];
  healthLogs: HealthLogEntry[];
  breeding: BreedingEntry[];
  feeds: FeedEntry[];
  trades: TradeEntry[];
  govtAlerts: GovtAlertItem[];
  vetHospitals: VetHospital[];
  reminders: FarmReminder[];
  assessments: Assessment[];
}
