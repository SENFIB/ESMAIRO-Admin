// The hub's private DTOs for this UI, not a guess at the Party Worker API.
export type UserStatus = 'active' | 'blocked';
export type Subscription = 'active' | 'expired' | 'none';
export type OrderStatus = 'paid' | 'pending' | 'cancelled' | 'failed';

export interface PartyUser {
  id: number;
  name: string;
  username: string;
  status: UserStatus;
  joinedAt: number;
  expiresAt: number | null;
  passwordChangedAt: number | null;
}
export interface PartyOrder {
  id: number;
  userId: number;
  days: number;
  amount: number;
  status: OrderStatus;
  createdAt: number;
}
export interface ActivationCode {
  id: number;
  code: string;
  days: number;
  createdAt: number;
  usedBy: number | null;
}
export interface BrandSettings {
  brand: string;
  email: string;
  contact: string;
}
export interface PartyData {
  users: PartyUser[];
  orders: PartyOrder[];
  codes: ActivationCode[];
  settings: BrandSettings;
}
export interface Login {
  username: string;
  password: string;
}
export interface PartyView {
  data: PartyData;
  signedIn: boolean;
  sampleLogin: Login | null;
  now: number;
}
export type PartyAction =
  | { type: 'create-user'; name: string; username: string; password: string; days: number }
  | { type: 'status'; id: number; status: UserStatus }
  | { type: 'password'; id: number; password: string }
  | { type: 'subscription'; id: number; operation: 'set' | 'extend' | 'reduce'; days: number }
  | { type: 'cancel'; id: number }
  | { type: 'order'; id: number; status: OrderStatus }
  | { type: 'create-codes'; days: number; count: number }
  | { type: 'delete-code'; id: number }
  | { type: 'settings'; settings: BrandSettings };

export const DAY = 86_400_000;
export function subscription(user: PartyUser, now: number): Subscription {
  if (user.expiresAt === null) return 'none';
  return user.expiresAt > now ? 'active' : 'expired';
}
export function remaining(user: PartyUser, now: number) {
  return user.expiresAt ? Math.max(0, Math.ceil((user.expiresAt - now) / DAY)) : 0;
}
export const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ['paid', 'failed', 'cancelled'],
  failed: ['pending', 'cancelled'],
  paid: ['cancelled'],
  cancelled: [],
};
