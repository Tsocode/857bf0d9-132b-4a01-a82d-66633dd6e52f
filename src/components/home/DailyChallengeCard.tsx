import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { PrimaryButton } from '@/src/components/ui/PrimaryButton';
import { PuzzlePreview } from './PuzzlePreview';

export function DailyChallengeCard() {
  const { theme, isDark, preferences } = useTheme();
  const router = useRouter();
  const content = (
    <View style={styles.content}>
      <View style={styles.textBlock}>
        <View style={[styles.label, { backgroundColor: theme.dailyChallengeBackground }]}>
          <View style={[styles.dot, { backgroundColor: theme.secondaryMint }]} />
          <Text style={[styles.labelText, { color: theme.secondaryMint }]}>
            DAILY CHALLENGE
          </Text>
        </View>
        <Text style={[styles.title, { color: theme.primaryText }]}>Find your flow.</Text>
        <Text style={[styles.description, { color: theme.secondaryText }]}>
          One puzzle each day. Complete it today to build a streak.
        </Text>
      </View>

      <View style={styles.previewWrap}>
        <PuzzlePreview />
      </View>

      <PrimaryButton
        label="Play daily puzzle"
        onPress={() => router.push('/daily-game')}
        style={styles.button}
      />
    </View>
  );

  if (isDark) {
    return (
      <LinearGradient
        colors={preferences.visualStyle === 'blast' ? ['#4C1D95', '#21154E'] : ['#141E30', '#0B1120']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, { borderColor: '#2A3B50' }]}
      >
        {content}
      </LinearGradient>
    );
  }

  return (
    <View style={[styles.card, { borderColor: theme.border, backgroundColor: theme.elevatedSurface }]}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 286,
    borderRadius: 24,
    borderWidth: 1,
  },
  content: { flex: 1, padding: 16 },
  textBlock: {},
  label: {
    height: 25,
    alignSelf: 'flex-start',
    borderRadius: 13,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: { width: 7, height: 7, borderRadius: 4, marginRight: 7 },
  labelText: {
    fontFamily: 'Fredoka_700Bold',
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.9,
  },
  title: {
    marginTop: 8,
    fontFamily: 'Fredoka_700Bold',
    fontSize: 25,
    lineHeight: 30,
  },
  description: {
    marginTop: 2,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
  },
  previewWrap: {
    height: 113,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: { marginTop: 4 },
});
