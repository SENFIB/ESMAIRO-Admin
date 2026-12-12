import { createContext, useContext } from 'react';
import type { PartyAction, PartyView } from '../contract';

export const titles = {
  dashboard: 'داشبورد',
  users: 'کاربران',
  orders: 'سفارش‌ها',
  codes: 'کدهای فعال‌سازی',
  settings: 'تنظیمات',
};
export type Page = keyof typeof titles;
export type Overlay =
  | { kind: 'new-user' | 'new-codes' | 'search' | 'guide' }
  | { kind: 'order'; id: number }
  | { kind: 'user'; id: number }
  | { kind: 'edit'; id: number; operation: 'password' | 'set' | 'extend' | 'reduce' };
export type Change = PartyAction | { type: 'logout' };
export type Confirmation = { action: Change; description: string };
export interface PartyUI {
  view: PartyView;
  users: Map<number, PartyView['data']['users'][number]>;
  navigate: (page: Page, filter?: string, search?: string) => void;
  show: (overlay: Overlay | null) => void;
  edit: (overlay: Overlay) => void;
  confirm: (action: Change, description: string) => void;
  notify: (message: string, isError?: boolean) => void;
  signIn: () => void;
  busy: boolean;
}
export const PartyContext = createContext<PartyUI | null>(null);
export function useParty() {
  const state = useContext(PartyContext);
  if (!state) throw new Error('Party context missing');
  return state;
}
