import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { InfoPage, InfoSection } from '@/src/components/settings/InfoPage';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function HowToPlayScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  return (
    <InfoPage title="How to play">
      <InfoSection title="Reach the target">Connect at least two neighboring tiles that add up to the target. Move up, down, left or right, not diagonally.</InfoSection>
      <InfoSection title="Submit a path">Tap tiles in order, then tap Submit, or drag across them and release. A wrong sum uses a move.</InfoSection>
      <InfoSection title="Hints and moves">Finish all targets before moves run out. Hint shows numbered tiles in order; follow them and submit. Each puzzle starts with three free hints. Clear removes the selection and hint.</InfoSection>
      <InfoSection title="Daily and practice">Daily Challenge uses a shared puzzle for the selected date. Practice lets you choose a difficulty and play new puzzles at your own pace.</InfoSection>
      <InfoSection title="Pause and restart">Pause to take a break. Your unfinished puzzle is saved on this device. Restart begins the current puzzle again and may ask you to confirm first.</InfoSection>
      <Pressable accessibilityRole="button" onPress={() => router.push('/onboarding?replay=1' as never)} style={[styles.replayButton, { backgroundColor: theme.primaryAccent }]}>
        <Text style={[styles.replayLabel, { color: theme.primaryButtonText }]}>Replay tutorial</Text>
      </Pressable>
    </InfoPage>
  );
}

const styles = StyleSheet.create({
  replayButton: { minHeight: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginVertical: 16 },
  replayLabel: { fontFamily: 'Inter_700Bold', fontSize: 14 },
});
