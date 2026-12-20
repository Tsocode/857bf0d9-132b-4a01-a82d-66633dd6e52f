import { Platform } from 'react-native';
import { monetizationConfig, type ServiceStatus } from './config';
import {
  connectNativeStore,
  disconnectNativeStore,
  fetchNativeProducts,
  finishNativePurchase,
  getNativeAvailablePurchases,
  requestNativePurchase,
  restoreNativePurchases,
  type NativeProduct,
  type NativePurchase,
  type NativeStoreError,
} from './nativeStoreAdapter';
import {
  cacheVerifiedEntitlement,
  clearVerifiedEntitlement,
  loadEntitlementEvidence,
  setEntitlementVerificationLoading,
  setEntitlementVerificationUnavailable,
} from './entitlements';
import {
  getStorePurchaseState,
  isSecureVerifierConfiguration,
  isVerifiedEntitlementActive,
  mapStorePurchaseError,
  parseVerifiedPurchase,
} from './purchasePolicy';

export type PurchaseStatus =
  | ServiceStatus
  | 'purchase-pending'
  | 'purchase-completed'
  | 'purchase-cancelled'
  | 'purchase-failed'
  | 'verification-pending'
  | 'purchase-restored';

export type PurchaseSnapshot = {
  status: PurchaseStatus;
  localizedPrice: string | null;
};

type PurchaseRequest = {
  resolve: (status: PurchaseStatus) => void;
  timeout: ReturnType<typeof setTimeout>;
};

const handledTransactions = new Set<string>();
const processingTransactions = new Set<string>();
const purchaseStatusListeners = new Set<(status: PurchaseStatus) => void>();
let purchaseStatus: PurchaseStatus = 'loading';
let productPrice: string | null = null;
let storeProducts: NativeProduct[] = [];
let connectionPromise: Promise<void> | null = null;
let purchaseRequest: PurchaseRequest | null = null;
let purchasesInitialized = false;
let storeConnected = false;

function setPurchaseStatus(status: PurchaseStatus): void {
  purchaseStatus = status;
  purchaseStatusListeners.forEach((listener) => listener(status));
}

export function subscribePurchaseStatus(listener: (status: PurchaseStatus) => void): () => void {
  purchaseStatusListeners.add(listener);
  return () => purchaseStatusListeners.delete(listener);
}

function isSecureVerificationConfigured(): boolean {
  return isSecureVerifierConfiguration(
    monetizationConfig.purchasesEnabled,
    monetizationConfig.verificationUrl,
    monetizationConfig.entitlementUrl,
  );
}

export function getPurchasesStatus(): ServiceStatus | PurchaseStatus {
  if (Platform.OS === 'web') return 'unsupported';
  if (!isSecureVerificationConfigured()) return 'disabled';
  return purchaseStatus;
}

export function getLocalizedPurchasePrice(): string | null {
  return productPrice;
}

async function postJson(url: string, body: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Purchase verification service returned HTTP ${response.status}.`);
  return response.json() as Promise<unknown>;
}

async function verifyStorePurchase(purchase: NativePurchase): Promise<boolean> {
  if (purchase.productId !== monetizationConfig.productId || purchase.purchaseState !== 'purchased') return false;
  const transactionId = purchase.transactionId ?? purchase.id;
  const response = parseVerifiedPurchase(await postJson(monetizationConfig.verificationUrl!, {
    action: 'verify',
    platform: Platform.OS,
    store: purchase.storeId,
    productId: purchase.productId,
    transactionId,
    purchaseToken: purchase.purchaseToken ?? null,
    transactionDate: purchase.transactionDate,
    packageName: Platform.OS === 'android' ? 'com.sumora.app' : 'com.tallyblast.app',
  }), purchase.productId, transactionId);
  await cacheVerifiedEntitlement(
    response.productId,
    response.transactionId,
    response.evidenceToken,
    response.expiresAt,
    response.active,
  );
  await finishNativePurchase(purchase);
  return isVerifiedEntitlementActive(response);
}

async function refreshCachedEntitlement(): Promise<boolean> {
  const evidence = await loadEntitlementEvidence();
  if (!evidence) {
    await clearVerifiedEntitlement();
    return false;
  }
  const response = parseVerifiedPurchase(await postJson(monetizationConfig.entitlementUrl!, {
    action: 'refresh',
    productId: evidence.productId,
    transactionId: evidence.transactionId,
    evidenceToken: evidence.evidenceToken,
  }), evidence.productId, evidence.transactionId);
  await cacheVerifiedEntitlement(
    response.productId,
    response.transactionId,
    response.evidenceToken,
    response.expiresAt,
    response.active,
  );
  return response.active;
}

function resolvePurchaseRequest(status: PurchaseStatus) {
  if (!purchaseRequest) return;
  clearTimeout(purchaseRequest.timeout);
  const request = purchaseRequest;
  purchaseRequest = null;
  request.resolve(status);
}

async function handlePurchaseUpdate(purchase: NativePurchase): Promise<void> {
  if (!storeConnected || purchase.productId !== monetizationConfig.productId) return;
  const flowState = getStorePurchaseState(purchase.purchaseState);
  if (flowState === 'purchase-pending') {
    setPurchaseStatus(flowState);
    resolvePurchaseRequest(flowState);
    return;
  }
  if (flowState !== 'verification-pending') return;

  const transactionKey = `${purchase.storeId}:${purchase.transactionId ?? purchase.id}`;
  if (handledTransactions.has(transactionKey) || processingTransactions.has(transactionKey)) return;
  processingTransactions.add(transactionKey);
  setPurchaseStatus('verification-pending');
  try {
    const active = await verifyStorePurchase(purchase);
    handledTransactions.add(transactionKey);
    if (handledTransactions.size > 256) handledTransactions.clear();
    setPurchaseStatus(active ? 'purchase-completed' : 'purchase-failed');
    resolvePurchaseRequest(active ? 'purchase-completed' : 'purchase-failed');
  } catch (failure) {
    setPurchaseStatus('verification-pending');
    setEntitlementVerificationUnavailable();
    console.error('Purchase verification is pending; the store transaction has not been finished.', failure);
    resolvePurchaseRequest('verification-pending');
  } finally {
    processingTransactions.delete(transactionKey);
  }
}

function handlePurchaseError(error: NativeStoreError): void {
  const status = mapStorePurchaseError(error.code ?? 'unknown');
  setPurchaseStatus(status);
  resolvePurchaseRequest(status);
  if (status === 'purchase-cancelled') {
    if (storeConnected && productPrice) setPurchaseStatus('ready');
    return;
  }
  console.warn('Store purchase failed', error.code ?? 'unknown', error.message);
  if (storeConnected && productPrice) setPurchaseStatus('ready');
}

export async function initializePurchases(): Promise<PurchaseSnapshot> {
  if (Platform.OS === 'web') return { status: 'unsupported', localizedPrice: null };
  if (!isSecureVerificationConfigured()) return { status: 'disabled', localizedPrice: null };
  if (purchasesInitialized) return { status: purchaseStatus, localizedPrice: productPrice };
  if (connectionPromise) {
    await connectionPromise;
    return { status: purchaseStatus, localizedPrice: productPrice };
  }

  connectionPromise = (async () => {
    setEntitlementVerificationLoading();
    try {
      await connectNativeStore(
        (purchase) => { void handlePurchaseUpdate(purchase); },
        handlePurchaseError,
      );
      storeConnected = true;
      purchasesInitialized = true;
      storeProducts = await fetchNativeProducts(monetizationConfig.productId);
      productPrice = storeProducts.find((product) => product.id === monetizationConfig.productId)?.displayPrice ?? null;
      setPurchaseStatus(productPrice ? 'ready' : 'unavailable');
      await refreshCachedEntitlement();
      const available = await getNativeAvailablePurchases();
      for (const purchase of available) {
        if (purchase.productId === monetizationConfig.productId && purchase.purchaseState === 'purchased') {
          await handlePurchaseUpdate(purchase);
        }
      }
      if (purchaseStatus === 'purchase-completed' || purchaseStatus === 'purchase-restored') {
        setPurchaseStatus(productPrice ? 'ready' : 'unavailable');
      }
    } catch (failure) {
      await disconnectNativeStore().catch((connectionFailure) => {
        console.warn('Unable to close the failed native billing connection', connectionFailure);
      });
      storeConnected = false;
      purchasesInitialized = false;
      setPurchaseStatus('unavailable');
      setEntitlementVerificationUnavailable();
      console.warn('Unable to initialize native purchases', failure);
    }
  })();

  try {
    await connectionPromise;
  } finally {
    connectionPromise = null;
  }
  return { status: purchaseStatus, localizedPrice: productPrice };
}

export async function purchaseAdRemoval(): Promise<{ status: PurchaseStatus }> {
  if (Platform.OS === 'web') return { status: 'unsupported' };
  if (!isSecureVerificationConfigured()) return { status: 'disabled' };
  const snapshot = await initializePurchases();
  if (snapshot.status !== 'ready' || !storeConnected) return { status: snapshot.status };
  if (purchaseRequest) return { status: 'purchase-pending' };

  setPurchaseStatus('purchase-pending');
  let purchaseTimeout: ReturnType<typeof setTimeout> | null = null;
  const result = new Promise<PurchaseStatus>((resolve) => {
    purchaseTimeout = setTimeout(() => {
      purchaseRequest = null;
      setPurchaseStatus(storeConnected && productPrice ? 'ready' : 'unavailable');
      resolve('unavailable');
    }, monetizationConfig.purchaseTimeoutMs);
    purchaseRequest = { resolve, timeout: purchaseTimeout };
  });
  try {
    await requestNativePurchase(monetizationConfig.productId);
  } catch (failure) {
    if (purchaseTimeout) clearTimeout(purchaseTimeout);
    purchaseRequest = null;
    setPurchaseStatus('purchase-failed');
    console.warn('Unable to start the store purchase flow', failure);
    if (storeConnected && productPrice) setPurchaseStatus('ready');
    return { status: 'purchase-failed' };
  }
  return { status: await result };
}

export async function restorePurchases(): Promise<{ status: PurchaseStatus }> {
  if (Platform.OS === 'web') return { status: 'unsupported' };
  if (!isSecureVerificationConfigured()) return { status: 'disabled' };
  try {
    const alreadyInitialized = purchasesInitialized;
    const snapshot = await initializePurchases();
    if (snapshot.status === 'unavailable' || !storeConnected) return { status: snapshot.status };
    if (alreadyInitialized) await refreshCachedEntitlement();
    await restoreNativePurchases();
    const available = await getNativeAvailablePurchases();
    const purchases = available.filter((purchase) =>
      purchase.productId === monetizationConfig.productId && purchase.purchaseState === 'purchased');
    if (purchases.length === 0) {
      setPurchaseStatus('ready');
      return { status: 'purchase-restored' };
    }
    let active = false;
    for (const purchase of purchases) active = (await verifyStorePurchase(purchase)) || active;
    setPurchaseStatus(active ? 'ready' : 'purchase-failed');
    return { status: active ? 'purchase-restored' : 'purchase-failed' };
  } catch (failure) {
    setPurchaseStatus('unavailable');
    setEntitlementVerificationUnavailable();
    console.warn('Unable to restore store purchases', failure);
    return { status: 'unavailable' };
  }
}

export async function refreshPurchaseEntitlement(): Promise<boolean> {
  if (Platform.OS === 'web' || !isSecureVerificationConfigured()) return false;
  if (!purchasesInitialized) {
    const snapshot = await initializePurchases();
    if (snapshot.status === 'unavailable' || snapshot.status === 'disabled') return false;
  }
  try {
    setEntitlementVerificationLoading();
    return await refreshCachedEntitlement();
  } catch (failure) {
    setEntitlementVerificationUnavailable();
    console.warn('Unable to refresh the verified purchase entitlement', failure);
    return false;
  }
}
