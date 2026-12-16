import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GameplayScreen } from '@/src/components/game/GameplayScreen';
import { dailySeedForDate, isAvailableDailyDate, localDateString } from '@/src/game/calendar';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function DailyGame() {
  const params = useLocalSearchParams<{ date?: string | string[]; fresh?: string }>();
  const router = useRouter();
  const { theme } = useTheme();
  const date = params.date === undefined ? localDateString() : typeof params.date === 'string' ? params.date : '';
  if (!isAvailableDailyDate(date)) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.primaryText }}>This daily puzzle is unavailable.</Text>
        <Pressable onPress={() => router.replace('/daily')} accessibilityRole="button" style={styles.button}>
          <Text style={{ color: theme.primaryAccent }}>Return to daily challenges</Text>
        </Pressable>
      </View>
    );
  }
  return <GameplayScreen key={`${date}-${params.fresh ?? ''}`} mode="daily" difficulty="medium" seed={dailySeedForDate(date)} puzzleDate={date} startFresh={params.fresh === '1'} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  button: { minHeight: 44, justifyContent: 'center' },
});
