import Constants from 'expo-constants';

import { InfoPage, InfoSection } from '@/src/components/settings/InfoPage';
import { BRAND } from '@/src/theme/config';

export default function AboutScreen() {
  const version = Constants.expoConfig?.version ?? 'Unknown';
  return (
    <InfoPage title={`About ${BRAND.name}`}>
      <InfoSection title={BRAND.name}>Connect numbers, hit the target and blast your score.</InfoSection>
      <InfoSection title="Version">{version}</InfoSection>
      <InfoSection title="Audio">The short game sound effects are original local assets. They play only when sound effects are enabled.</InfoSection>
      <InfoSection title="Accessibility">The game includes configurable haptics and reduced motion preferences, and follows the device motion-reduction setting.</InfoSection>
    </InfoPage>
  );
}
