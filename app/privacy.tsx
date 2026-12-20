import { InfoPage, InfoSection } from '@/src/components/settings/InfoPage';
import { BRAND } from '@/src/theme/config';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import { refreshConsentSnapshot, showPrivacyOptions } from '@/src/services/monetization/consent';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function PrivacyScreen() {
  const { theme } = useTheme();
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    refreshConsentSnapshot().then((snapshot) => {
      if (active) setPrivacyOptionsRequired(snapshot.privacyOptionsRequired);
    }).catch((failure) => console.error('Unable to load privacy options', failure));
    return () => { active = false; };
  }, []);

  return (
    <InfoPage title="Privacy">
      <InfoSection title="Stored on this device">{BRAND.name} saves your preferences, active puzzle, results, statistics, and achievements locally on this device so your progress is available when you return.</InfoSection>
      <InfoSection title="No account required">You can play without creating an account or entering personal information. Sound effects are bundled with the app and do not require microphone access.</InfoSection>
      <InfoSection title="Your choices">Use Reset settings to restore preferences. Use Reset game progress to remove saved puzzles and game records. These actions are separate, and resetting progress keeps your preferences.</InfoSection>
      <InfoSection title="Sharing">If you choose to share a result, the text is passed to the share feature provided by your device or browser. It is not sent automatically.</InfoSection>
      <InfoSection title="Advertisements and purchases">Ads are requested only after the Google consent SDK says they may be requested; declining consent never blocks gameplay. Ads and purchases can remain unavailable if the service, store, or secure purchase verifier is not configured. Store payments are handled by Apple or Google; this app does not collect card details.</InfoSection>
      {Platform.OS !== 'web' && privacyOptionsRequired ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            showPrivacyOptions().then((snapshot) => {
              setPrivacyOptionsRequired(snapshot.privacyOptionsRequired);
              setMessage(snapshot.status === 'unavailable'
                ? 'Privacy choices are temporarily unavailable. The game remains playable.'
                : 'Your advertising privacy choices have been updated.');
            }).catch((failure) => {
              console.error('Unable to update advertising privacy choices', failure);
              setMessage('Privacy choices are temporarily unavailable. The game remains playable.');
            });
          }}
          style={[styles.privacyButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={{ color: theme.primaryAccent, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>Advertising privacy options</Text>
        </Pressable>
      ) : null}
      {message ? <Text accessibilityRole="alert" style={[styles.message, { color: theme.secondaryText }]}>{message}</Text> : null}
    </InfoPage>
  );
}

const styles = StyleSheet.create({
  privacyButton: { minHeight: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, marginTop: 16 },
  message: { marginTop: 10, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
});
