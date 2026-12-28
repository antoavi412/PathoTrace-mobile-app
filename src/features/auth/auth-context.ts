import { createContext, useContext } from 'react';

import type { AppLanguage } from '@/constants/i18n';
import type { User } from '@/types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface RegisterFarmerInput {
  name: string;
  phone: string;
  village: string;
  language: AppLanguage;
  password: string;
}

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  token: string | null;
  isDemo: boolean;
  sessionExpired: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  registerFarmer: (input: RegisterFarmerInput) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'phone'>>) => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
