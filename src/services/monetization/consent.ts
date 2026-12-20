import { Platform } from 'react-native';
import { monetizationConfig, type ServiceStatus } from './config';
import { initializeNativeAds, readAdsConsent, requestAdsConsent, showAdsPrivacyOptions } from './nativeAdSdk';

export type ConsentSnapshot = {
  status: ServiceStatus;
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
};

const initialSnapshot: ConsentSnapshot = {
  status: Platform.OS === 'web' ? 'unsupported' : 'loading',
  canRequestAds: false,
  privacyOptionsRequired: false,
};

let snapshot = initialSnapshot;
let consentRequest: Promise<ConsentSnapshot> | null = null;
let adsInitialized = false;

async function initializeAdSdkIfAllowed(canRequest: boolean): Promise<void> {
  if (!canRequest || adsInitialized ||
      (!monetizationConfig.development && !monetizationConfig.adsEnabled)) return;
  await initializeNativeAds();
  adsInitialized = true;
}

export function getConsentSnapshot(): ConsentSnapshot {
  return snapshot;
}

export function getConsentStatus(): ServiceStatus {
  return snapshot.status;
}

export function canRequestAds(): boolean {
  return snapshot.canRequestAds &&
    (monetizationConfig.development || monetizationConfig.adsEnabled);
}

export async function initializeConsent(): Promise<ConsentSnapshot> {
  if (Platform.OS === 'web') {
    snapshot = initialSnapshot;
    return snapshot;
  }
  if (!monetizationConfig.development && !monetizationConfig.adsEnabled) {
    snapshot = { status: 'disabled', canRequestAds: false, privacyOptionsRequired: false };
    return snapshot;
  }
  if (consentRequest) return consentRequest;

  consentRequest = (async () => {
    try {
      const info = await requestAdsConsent();
      snapshot = {
        status: info.canRequestAds ? 'ready' : 'disabled',
        canRequestAds: info.canRequestAds,
        privacyOptionsRequired: info.privacyOptionsRequired,
      };
      await initializeAdSdkIfAllowed(snapshot.canRequestAds);
    } catch (failure) {
      snapshot = { status: 'unavailable', canRequestAds: false, privacyOptionsRequired: false };
      console.warn('Unable to initialize advertising consent', failure);
    }
    return snapshot;
  })();

  try {
    return await consentRequest;
  } finally {
    consentRequest = null;
  }
}

export async function refreshConsentSnapshot(): Promise<ConsentSnapshot> {
  if (Platform.OS === 'web') return initialSnapshot;
  if (snapshot.status === 'loading') return initializeConsent();
  try {
    const info = await readAdsConsent();
    snapshot = {
      status: info.canRequestAds ? 'ready' : 'disabled',
      canRequestAds: info.canRequestAds,
      privacyOptionsRequired: info.privacyOptionsRequired,
    };
    return snapshot;
  } catch (failure) {
    console.warn('Unable to read advertising consent', failure);
    return { ...snapshot, status: 'unavailable', canRequestAds: false };
  }
}

export async function showPrivacyOptions(): Promise<ConsentSnapshot> {
  if (Platform.OS === 'web') return initialSnapshot;
  try {
    const current = await readAdsConsent();
    if (!current.privacyOptionsRequired) {
      snapshot = {
        status: current.canRequestAds ? 'ready' : 'disabled',
        canRequestAds: current.canRequestAds,
        privacyOptionsRequired: false,
      };
      return snapshot;
    }
    const updated = await showAdsPrivacyOptions();
    snapshot = {
      status: updated.canRequestAds ? 'ready' : 'disabled',
      canRequestAds: updated.canRequestAds,
      privacyOptionsRequired: updated.privacyOptionsRequired,
    };
    await initializeAdSdkIfAllowed(updated.canRequestAds);
    return snapshot;
  } catch (failure) {
    console.warn('Unable to display advertising privacy options', failure);
    snapshot = { ...snapshot, status: 'unavailable', canRequestAds: false };
    return snapshot;
  }
}
