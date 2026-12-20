import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { monetizationConfig, type ServiceStatus } from './config';

export const ENTITLEMENT_CACHE_KEY = 'sumora.entitlements.v1';

type EntitlementEvidence = {
  schemaVersion: 1;
  productId: string;
  transactionId: string;
  evidenceToken: string;
  expiresAt: number;
  cachedAt: number;
};

export type AdRemovalEntitlement = {
  status: ServiceStatus;
  active: boolean;
};

let verifiedActive = false;
let verificationStatus: ServiceStatus = 'loading';

export function getAdRemovalEntitlement(): AdRemovalEntitlement {
  if (Platform.OS === 'web') return { status: 'unsupported', active: false };
  if (!monetizationConfig.purchasesEnabled) return { status: 'disabled', active: false };
  return { status: verificationStatus, active: verifiedActive };
}

export async function loadEntitlementEvidence(): Promise<EntitlementEvidence | null> {
  const raw = await AsyncStorage.getItem(ENTITLEMENT_CACHE_KEY);
  if (raw === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error('Saved purchase evidence is corrupt.');
  }
  if (!value || typeof value !== 'object') throw new Error('Saved purchase evidence is corrupt.');
  const evidence = value as Partial<EntitlementEvidence>;
  if (evidence.schemaVersion !== 1 || evidence.productId !== monetizationConfig.productId ||
      typeof evidence.transactionId !== 'string' || typeof evidence.evidenceToken !== 'string' ||
      !evidence.evidenceToken || !Number.isFinite(evidence.cachedAt) ||
      !Number.isFinite(evidence.expiresAt)) {
    throw new Error('Saved purchase evidence is corrupt.');
  }
  if ((evidence.expiresAt as number) <= Date.now()) {
    await clearVerifiedEntitlement();
    return null;
  }
  return evidence as EntitlementEvidence;
}

export async function cacheVerifiedEntitlement(
  productId: string,
  transactionId: string,
  evidenceToken: string,
  expiresAt: number,
  active: boolean,
): Promise<void> {
  if (productId !== monetizationConfig.productId || !transactionId || !evidenceToken ||
      (active && (!Number.isFinite(expiresAt) || expiresAt <= Date.now()))) {
    throw new Error('Verified purchase evidence does not match the configured product.');
  }
  if (active) {
    await AsyncStorage.setItem(ENTITLEMENT_CACHE_KEY, JSON.stringify({
      schemaVersion: 1,
      productId,
      transactionId,
      evidenceToken,
      expiresAt,
      cachedAt: Date.now(),
    } satisfies EntitlementEvidence));
  } else {
    await AsyncStorage.removeItem(ENTITLEMENT_CACHE_KEY);
  }
  verifiedActive = active;
  verificationStatus = 'ready';
}

export async function clearVerifiedEntitlement(): Promise<void> {
  await AsyncStorage.removeItem(ENTITLEMENT_CACHE_KEY);
  verifiedActive = false;
  verificationStatus = 'ready';
}

export function setEntitlementVerificationUnavailable(): void {
  verifiedActive = false;
  verificationStatus = 'unavailable';
}

export function setEntitlementVerificationLoading(): void {
  verifiedActive = false;
  verificationStatus = 'loading';
}
