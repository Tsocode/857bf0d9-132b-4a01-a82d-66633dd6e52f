import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Achievements } from '@/src/components/stats/Achievements';
import { useStatisticsDashboard } from '@/src/hooks/useStatisticsDashboard';
import { useTheme } from '@/src/theme/ThemeProvider';
import { metrics } from '@/src/game/analytics';
import { localDateString } from '@/src/game/calendar';
import { ACHIEVEMENT_DEFINITIONS } from '@/src/game/achievementDefinitions';

export default function AchievementGallery() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data, error } = useStatisticsDashboard();
  const count = data?.achievements.filter((item) => ACHIEVEMENT_DEFINITIONS.some((definition) => definition.id === item.id)).length ?? 0;
  const summary = data ? metrics(data.analytics, data.ledger, 'all', localDateString()) : null;
  return <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={[styles.content, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24 }]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}><Text style={{ color: theme.primaryAccent }}>‹ Back</Text></Pressable>
    <Text style={[styles.title, { color: theme.primaryText }]}>Achievements</Text>
    <Text style={[styles.body, { color: theme.secondaryText }]}>Celebrate every milestone.</Text>
    {error ? <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text> : null}
    {data ? <><Text style={[styles.body, { color: theme.secondaryText }]}>{count} of 12 unlocked</Text>
      <View style={[styles.track, { backgroundColor: theme.tileBackground }]}><View style={{ height: 7, width: `${Math.min(count, 12) / 12 * 100}%`, backgroundColor: theme.primaryAccent }} /></View>
      <Achievements earned={data.achievements} solved={summary?.solved} bestStreak={summary?.bestStreak} bestScore={summary?.bestScore} /></> : !error && <Text style={[styles.body, { color: theme.secondaryText }]}>Loading achievements…</Text>}
  </ScrollView>;
}
const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', minWidth: 44 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 28, lineHeight: 34 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 8 },
  track: { height: 7, borderRadius: 4, overflow: 'hidden', marginTop: 12 },
});
