import test, { mock } from 'node:test';
import assert from 'node:assert/strict';

test('native store adapter handles cancellation, pending events, verified restore, revocation, and duplicate callbacks', async () => {
  process.env.EXPO_PUBLIC_PURCHASES_PRODUCTION = 'true';
  process.env.EXPO_PUBLIC_IAP_VERIFICATION_URL = 'https://verify.example/purchase';
  process.env.EXPO_PUBLIC_IAP_ENTITLEMENT_URL = 'https://verify.example/entitlement';

  const storage = new Map<string, string>();
  mock.module('@react-native-async-storage/async-storage', { defaultExport: {
    async getItem(key: string) { return storage.get(key) ?? null; },
    async setItem(key: string, value: string) { storage.set(key, value); },
    async removeItem(key: string) { storage.delete(key); },
  } });
  mock.module('react-native', { namedExports: { Platform: { OS: 'android' } } });

  const onPurchaseUpdate: { current: ((purchase: unknown) => void) | null } = { current: null };
  const onPurchaseError: { current: ((error: { code: string; message: string }) => void) | null } = { current: null };
  let purchases: unknown[] = [];
  let finishCount = 0;
  let verificationCount = 0;
  let serverActive = true;
  mock.module('../src/services/monetization/nativeStoreAdapter', { namedExports: {
    async connectNativeStore(
      onPurchase: (purchase: unknown) => void,
      onError: (error: { code: string; message: string }) => void,
    ) {
      onPurchaseUpdate.current = onPurchase;
      onPurchaseError.current = onError;
    },
    async disconnectNativeStore() {},
    async fetchNativeProducts() { return [{ id: 'tallyblast_plus_lifetime', displayPrice: '$2.99' }]; },
    async getNativeAvailablePurchases() { return purchases; },
    async requestNativePurchase() {
      onPurchaseError.current?.({ code: 'user-cancelled', message: 'cancelled by user' });
    },
    async restoreNativePurchases() {},
    async finishNativePurchase() { finishCount += 1; },
  } });

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_input, init) => {
    const body = JSON.parse(String(init?.body)) as { action: string; productId: string; transactionId: string };
    verificationCount += 1;
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          verified: true,
          active: serverActive,
          productId: body.productId,
          transactionId: body.transactionId,
          evidenceToken: serverActive ? `signed-${body.transactionId}` : `revoked-${body.transactionId}`,
          expiresAt: Date.now() + 60_000,
        };
      },
    } as Response;
  };

  try {
    const purchasesService = await import('../src/services/monetization/purchases');
    const entitlementService = await import('../src/services/monetization/entitlements');
    const initialized = await purchasesService.initializePurchases();
    assert.equal(initialized.status, 'ready');
    assert.equal(initialized.localizedPrice, '$2.99');

    assert.deepEqual(await purchasesService.purchaseAdRemoval(), { status: 'purchase-cancelled' });
    assert.equal(finishCount, 0);
    assert.equal(purchasesService.getPurchasesStatus(), 'ready');

    const purchase = {
      productId: 'tallyblast_plus_lifetime',
      purchaseState: 'purchased',
      transactionId: 'tx-verified',
      id: 'tx-verified',
      storeId: 'play',
      purchaseToken: 'private-store-token',
      transactionDate: 1_700_000_000_000,
    };
    onPurchaseUpdate.current?.(purchase);
    onPurchaseUpdate.current?.(purchase);
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(verificationCount, 1);
    assert.equal(finishCount, 1);

    purchases = [purchase];
    assert.deepEqual(await purchasesService.restorePurchases(), { status: 'purchase-restored' });
    assert.equal(entitlementService.getAdRemovalEntitlement().active, true);
    assert.equal(storage.has('sumora.entitlements.v1'), true);

    purchases = [];
    assert.deepEqual(await purchasesService.restorePurchases(), { status: 'purchase-restored' });
    assert.equal(entitlementService.getAdRemovalEntitlement().active, true);
    assert.equal(storage.has('sumora.entitlements.v1'), true);

    serverActive = false;
    assert.deepEqual(await purchasesService.restorePurchases(), { status: 'purchase-restored' });
    assert.equal(entitlementService.getAdRemovalEntitlement().active, false);
    assert.equal(storage.has('sumora.entitlements.v1'), false);

    purchases = [purchase];
    assert.deepEqual(await purchasesService.restorePurchases(), { status: 'purchase-failed' });
    assert.equal(entitlementService.getAdRemovalEntitlement().active, false);
    assert.equal(storage.has('sumora.entitlements.v1'), false);

    purchases = [];
    assert.deepEqual(await purchasesService.restorePurchases(), { status: 'purchase-restored' });
    assert.equal(entitlementService.getAdRemovalEntitlement().active, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
