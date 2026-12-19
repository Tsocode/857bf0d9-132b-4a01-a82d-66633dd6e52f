import { Platform } from 'react-native';
import { monetizationConfig, type ServiceStatus } from './config';

export type AdRemovalEntitlement = {
  status: ServiceStatus | 'verification-pending';
  active: boolean;
};

export function getAdRemovalEntitlement(): AdRemovalEntitlement {
  if (Platform.OS === 'web') return { status: 'unsupported', active: false };
  if (!monetizationConfig.purchasesEnabled) return { status: 'disabled', active: false };
  return { status: 'unavailable', active: false };
}
