import { Platform } from 'react-native';
import {
  endConnection,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
  type ExpoPurchaseError,
  type Product,
  type Purchase,
} from 'expo-iap';

let connected = false;
let connecting: Promise<void> | null = null;
let purchaseUpdates: { remove: () => void } | null = null;
let purchaseErrors: { remove: () => void } | null = null;

export type NativeProduct = Product;
export type NativePurchase = Purchase;
export type NativeStoreError = ExpoPurchaseError;

export async function connectNativeStore(
  onPurchase: (purchase: NativePurchase) => void,
  onError: (error: NativeStoreError) => void,
): Promise<void> {
  if (connected) return;
  if (connecting) return connecting;
  connecting = (async () => {
    purchaseUpdates = purchaseUpdatedListener(onPurchase);
    purchaseErrors = purchaseErrorListener(onError);
    try {
      await initConnection();
      connected = true;
    } catch (failure) {
      purchaseUpdates.remove();
      purchaseErrors.remove();
      purchaseUpdates = null;
      purchaseErrors = null;
      throw failure;
    }
  })();
  try {
    await connecting;
  } finally {
    connecting = null;
  }
}

export async function disconnectNativeStore(): Promise<void> {
  purchaseUpdates?.remove();
  purchaseErrors?.remove();
  purchaseUpdates = null;
  purchaseErrors = null;
  if (connected) await endConnection();
  connected = false;
}

export async function fetchNativeProducts(productId: string): Promise<NativeProduct[]> {
  const products = await fetchProducts({ skus: [productId], type: 'in-app' });
  return Array.isArray(products) ? products as NativeProduct[] : [];
}

export async function getNativeAvailablePurchases(): Promise<NativePurchase[]> {
  return getAvailablePurchases();
}

export async function requestNativePurchase(productId: string): Promise<void> {
  await requestPurchase({
    type: 'in-app',
    request: Platform.OS === 'ios'
      ? { apple: { sku: productId } }
      : { google: { skus: [productId] } },
  });
}

export async function restoreNativePurchases(): Promise<void> {
  await restorePurchases();
}

export async function finishNativePurchase(purchase: NativePurchase): Promise<void> {
  await finishTransaction({ purchase, isConsumable: false });
}
