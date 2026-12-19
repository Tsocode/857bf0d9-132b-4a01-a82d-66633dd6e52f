import { Platform } from 'react-native';
import { monetizationConfig, type ServiceStatus } from './config';

export function getConsentStatus(): ServiceStatus {
  if (Platform.OS === 'web') return 'unsupported';
  return monetizationConfig.adsEnabled ? 'unavailable' : 'disabled';
}
