import { getAuthHeaders } from './userService';
import type {
  AdminCoinsOverviewResponse,
  AdminGrantCoinType,
  CoinBuyOrder,
  CoinSellOrder,
  CoinTierType,
  CoinTransferLog,
  GamerProgressClient,
  IoisGiftCardRecord,
  ScheduledCoinGrant,
} from '../types/playHub';

export interface MyCoinsOrdersResponse {
  success: boolean;
  error?: string;
  officialUpi: { upiId: string; payeeName: string };
  progress?: GamerProgressClient;
  buyOrders: CoinBuyOrder[];
  sellOrders: CoinSellOrder[];
  giftCards: IoisGiftCardRecord[];
  ledger: CoinTransferLog[];
}

async function coinRequest<T = any>(
  url: string,
  method: 'GET' | 'POST',
  body?: Record<string, any>,
  asAdmin = false
): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers: {
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      ...getAuthHeaders(asAdmin),
    },
    ...(method === 'POST' && body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({ success: false, error: 'Invalid server response' }));
  return data as T;
}

export const fetchMyCoinsOrdersApi = (userId: string) =>
  coinRequest<MyCoinsOrdersResponse>(
    `/api/coins/my-orders?userId=${encodeURIComponent(userId)}`,
    'GET',
    undefined,
    false
  );

export const submitCoinBuyOrderApi = (payload: {
  userId: string;
  packId?: string;
  coinTier?: CoinTierType;
  inrAmount?: number;
  utr: string;
  screenshotUrl?: string;
  userNote?: string;
}) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    pendingVerification?: boolean;
    order?: CoinBuyOrder;
    progress?: GamerProgressClient;
  }>('/api/coins/buy-order', 'POST', payload, false);

export const submitCoinSellOrderApi = (payload: {
  userId: string;
  coinTier: CoinTierType;
  coinsAmount: number;
  userUpiId: string;
  accountHolderName?: string;
}) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    order?: CoinSellOrder;
    progress?: GamerProgressClient;
  }>('/api/coins/sell-order', 'POST', payload, false);

export const convertSilverToFamilyApi = (userId: string, silverAmount: number) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    silverSpent?: number;
    familyCoinsAdded?: number;
    progress?: GamerProgressClient;
  }>('/api/coins/convert-silver-family', 'POST', { userId, silverAmount }, false);

export const buyIoisGiftCardApi = (payload: {
  userId: string;
  cardPackId: string;
  recipientNote?: string;
}) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    giftCard?: IoisGiftCardRecord;
    progress?: GamerProgressClient;
  }>('/api/coins/buy-giftcard', 'POST', payload, false);

export const redeemIoisGiftCardApi = (userId: string, code: string) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    giftCard?: IoisGiftCardRecord;
    progress?: GamerProgressClient;
  }>('/api/coins/redeem-giftcard', 'POST', { userId, code }, false);

export const convertDiamondToGoldApi = (userId: string, diamondAmount: number) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    diamondSpent?: number;
    goldAdded?: number;
    progress?: GamerProgressClient;
  }>('/api/coins/convert-diamond-gold', 'POST', { userId, diamondAmount }, false);

// =========================================================================
// ADMIN PANEL COINS CONTROL & UPI VERIFICATION APIS
// =========================================================================
export const fetchAdminCoinsOverviewApi = () =>
  coinRequest<AdminCoinsOverviewResponse>('/api/admin/coins/overview', 'GET', undefined, true);

export const adminVerifyCoinBuyOrderApi = (payload: {
  orderId: string;
  action: 'verify' | 'reject';
  bonusCoins?: number;
  adminNote?: string;
}) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    order?: CoinBuyOrder;
    progress?: GamerProgressClient;
  }>('/api/admin/coins/verify-buy', 'POST', payload, true);

export const adminProcessCoinSellOrderApi = (payload: {
  orderId: string;
  action: 'paid' | 'reject';
  payoutUtr?: string;
  adminNote?: string;
}) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    order?: CoinSellOrder;
    progress?: GamerProgressClient;
  }>('/api/admin/coins/process-sell', 'POST', payload, true);

export const adminDirectCoinTransferApi = (payload: {
  userId: string;
  coinType: AdminGrantCoinType;
  mode: 'credit' | 'deduct' | 'schedule';
  amount: number;
  scheduledFor?: string;
  note?: string;
}) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    progress?: GamerProgressClient;
    scheduledGrant?: ScheduledCoinGrant;
  }>('/api/admin/coins/direct-transfer', 'POST', payload, true);

export const adminCancelScheduledCoinApi = (scheduleId: string) =>
  coinRequest<{
    success: boolean;
    error?: string;
    message?: string;
    scheduledGrant?: ScheduledCoinGrant;
  }>('/api/admin/coins/cancel-schedule', 'POST', { scheduleId }, true);
