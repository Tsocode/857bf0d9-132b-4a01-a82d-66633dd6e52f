import type { ExpoPurchaseError, Product, Purchase } from 'expo-iap';

export type NativeProduct = Product;
export type NativePurchase = Purchase;
export type NativeStoreError = ExpoPurchaseError;

export async function connectNativeStore(
  _onPurchase: (purchase: NativePurchase) => void,
  _onError: (error: NativeStoreError) => void,
): Promise<void> {}

export async function disconnectNativeStore(): Promise<void> {}

export async function fetchNativeProducts(_productId: string): Promise<NativeProduct[]> {
  return [];
}

export async function getNativeAvailablePurchases(): Promise<NativePurchase[]> {
  return [];
}

export async function requestNativePurchase(_productId: string): Promise<void> {}

export async function restoreNativePurchases(): Promise<void> {}

export async function finishNativePurchase(_purchase: NativePurchase): Promise<void> {}
