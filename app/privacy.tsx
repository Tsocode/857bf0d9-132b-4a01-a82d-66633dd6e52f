import { InfoPage, InfoSection } from '@/src/components/settings/InfoPage';
import { BRAND } from '@/src/theme/config';

export default function PrivacyScreen() {
  return (
    <InfoPage title="Privacy">
      <InfoSection title="Stored on this device">{BRAND.name} saves your preferences, active puzzle, results, statistics, and achievements locally on this device so your progress is available when you return.</InfoSection>
      <InfoSection title="No account required">You can play without creating an account or entering personal information. Sound effects are bundled with the app and do not require microphone access.</InfoSection>
      <InfoSection title="Your choices">Use Reset settings to restore preferences. Use Reset game progress to remove saved puzzles and game records. These actions are separate, and resetting progress keeps your preferences.</InfoSection>
      <InfoSection title="Sharing">If you choose to share a result, the text is passed to the share feature provided by your device or browser. It is not sent automatically.</InfoSection>
      <InfoSection title="Advertisements and purchases">Advertising and purchases are disabled in this build. Native advertising and store libraries are included for future development; their data practices and consent requirements must be reviewed before these features are enabled. Store purchases, when available, are handled by your device&apos;s app store.</InfoSection>
    </InfoPage>
  );
}
