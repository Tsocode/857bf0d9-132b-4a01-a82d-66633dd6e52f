export type PurchaseVerification = {
  verified: true;
  active: boolean;
  productId: string;
  transactionId: string;
  evidenceToken: string;
  expiresAt: number;
};

export function isSecureVerifierConfiguration(enabled: boolean, verificationUrl: string | null, entitlementUrl: string | null): boolean {
  return enabled &&
    typeof verificationUrl === 'string' && verificationUrl.startsWith('https://') &&
    typeof entitlementUrl === 'string' && entitlementUrl.startsWith('https://');
}

export function parseVerifiedPurchase(value: unknown, productId: string, transactionId?: string): PurchaseVerification {
  if (!value || typeof value !== 'object') throw new Error('The purchase verifier returned an invalid response.');
  const response = value as Partial<PurchaseVerification>;
  if (response.verified !== true || typeof response.active !== 'boolean' ||
      response.productId !== productId || typeof response.transactionId !== 'string' ||
      (transactionId !== undefined && response.transactionId !== transactionId) ||
      typeof response.evidenceToken !== 'string' || !response.evidenceToken ||
      typeof response.expiresAt !== 'number' || !Number.isFinite(response.expiresAt) ||
      response.expiresAt <= Date.now()) {
    throw new Error('The purchase verifier did not confirm the expected store transaction.');
  }
  return response as PurchaseVerification;
}

export function mapStorePurchaseError(code: string): 'purchase-cancelled' | 'purchase-failed' {
  return code === 'user-cancelled' ? 'purchase-cancelled' : 'purchase-failed';
}

export function getStorePurchaseState(state: string): 'purchase-pending' | 'verification-pending' | null {
  if (state === 'pending') return 'purchase-pending';
  if (state === 'purchased') return 'verification-pending';
  return null;
}

export function isVerifiedEntitlementActive(response: PurchaseVerification): boolean {
  return response.verified && response.active;
}
