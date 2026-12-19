import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResultRows } from '@/src/components/stats/StatisticsDashboard';
import { useStatisticsDashboard } from '@/src/hooks/useStatisticsDashboard';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function HistoryScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data, error } = useStatisticsDashboard();
  const [mode, setMode] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [outcome, setOutcome] = useState('all');
  const filters = [
    { title: 'Mode', choices: ['all', 'daily', 'practice'], value: mode, set: setMode },
    { title: 'Difficulty', choices: ['all', 'easy', 'medium', 'hard'], value: difficulty, set: setDifficulty },
    { title: 'Outcome', choices: ['all', 'victory', 'failure'], value: outcome, set: setOutcome },
  ];
  const results = data?.results.filter((result) =>
    (mode === 'all' || result.mode === mode) && (difficulty === 'all' || result.difficulty === difficulty) &&
    (outcome === 'all' || result.outcome === outcome)) ?? [];
  return <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={[styles.content, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24 }]}>
    <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.back}><Text style={{ color: theme.primaryAccent }}>‹ Back</Text></Pressable>
    <Text style={[styles.title, { color: theme.primaryText }]}>Game history</Text>
    <Text style={[styles.body, { color: theme.secondaryText }]}>Detailed history retains up to 50 recent attempts; lifetime totals are stored separately.</Text>
    {filters.map((filter) => <View key={filter.title}><Text style={[styles.body, { color: theme.primaryText }]}>{filter.title}</Text><View style={styles.filter}>
      {filter.choices.map((choice) => <Pressable key={choice} onPress={() => filter.set(choice)} accessibilityRole="button" accessibilityState={{ selected: filter.value === choice }} style={styles.choice}>
        <Text style={{ color: filter.value === choice ? theme.primaryAccent : theme.secondaryText }}>{choice}</Text></Pressable>)}
    </View></View>)}
    {error ? <Text accessibilityRole="alert" style={{ color: theme.error }}>{error}</Text> : null}
    {data && !results.length ? <Text style={[styles.body, { color: theme.secondaryText }]}>No recorded games match these filters.</Text> : null}
    <ResultRows results={results} />
  </ScrollView>;
}
const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  back: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 28, lineHeight: 34 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 8 },
  filter: { flexDirection: 'row', flexWrap: 'wrap' }, choice: { minHeight: 44, minWidth: 44, justifyContent: 'center', paddingRight: 16 },
});
