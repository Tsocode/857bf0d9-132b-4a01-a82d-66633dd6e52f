import { Platform } from 'react-native';
import { monetizationConfig, type ServiceStatus } from './config';

export type PurchaseStatus = ServiceStatus | 'purchase-pending' | 'purchase-completed' | 'purchase-failed' | 'verification-pending';

export function getPurchasesStatus(): ServiceStatus {
  if (Platform.OS === 'web') return 'unsupported';
  return monetizationConfig.purchasesEnabled ? 'unavailable' : 'disabled';
}

export async function purchaseAdRemoval(): Promise<{ status: PurchaseStatus }> {
  const status = getPurchasesStatus();
  return { status: status === 'unsupported' ? 'unsupported' : status === 'disabled' ? 'disabled' : 'unavailable' };
}

export async function restorePurchases(): Promise<{ status: PurchaseStatus }> {
  return purchaseAdRemoval();
}
