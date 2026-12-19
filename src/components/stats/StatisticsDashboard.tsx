import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currentWeek, metrics, periodStart, performanceBuckets, type AnalyticsAttempt, type Period } from '@/src/game/analytics';
import { addCalendarDays } from '@/src/game/calendar';
import type { ResultSnapshot } from '@/src/game/results';
import { useStatisticsDashboard } from '@/src/hooks/useStatisticsDashboard';
import { useTheme } from '@/src/theme/ThemeProvider';
import { Achievements } from './Achievements';
import { ACHIEVEMENT_DEFINITIONS } from '@/src/game/achievementDefinitions';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';

const periods: { value: Period; label: string }[] = [{ value: 'all', label: 'All time' }, { value: '30', label: '30 days' }, { value: '7', label: '7 days' }];

function MetricCard({ label, value, suffix = '', icon, iconColor }: { label: string; value: number | null; suffix?: string; icon: 'checkmark-circle-outline' | 'trophy-outline' | 'radio-button-on-outline' | 'flame-outline'; iconColor: string }) {
  const { theme } = useTheme();
  const reducedMotion = useEffectiveReducedMotion();
  const [animation] = useState(() => new Animated.Value(value ?? 0));
  const [display, setDisplay] = useState(value ?? 0);
  useEffect(() => {
    const listener = animation.addListener(({ value: next }) => setDisplay(Math.round(next)));
    if (reducedMotion) { animation.setValue(value ?? 0); }
    else Animated.timing(animation, { toValue: value ?? 0, duration: 350, useNativeDriver: false }).start();
    return () => animation.removeListener(listener);
  }, [animation, value, reducedMotion]);
  const spoken = value === null ? 'not available' : `${value.toLocaleString()}${suffix}`;
  return <View accessible accessibilityLabel={`${label}: ${spoken}`} style={[styles.summary, { backgroundColor: theme.surface, borderColor: theme.border }]}>
    <Ionicons name={icon} size={20} color={iconColor} style={{ position: 'absolute', right: 12, top: 12 }} />
    <Text style={[styles.small, { color: theme.secondaryText }]}>{label}</Text>
    <Text style={[styles.value, { color: theme.primaryText }]}>{value === null ? '—' : `${display.toLocaleString()}${suffix}`}</Text>
  </View>;
}

function AnimatedBar({ fraction, color }: { fraction: number; color: string }) {
  const reducedMotion = useEffectiveReducedMotion();
  const [height] = useState(() => new Animated.Value(reducedMotion ? fraction : 0));
  useEffect(() => {
    if (reducedMotion) { height.setValue(fraction); return; }
    const animation = Animated.timing(height, { toValue: fraction, duration: 450, easing: Easing.out(Easing.ease), useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [height, fraction, reducedMotion]);
  return <Animated.View style={[styles.barFill, { height: height.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), backgroundColor: color }]} />;
}

export function ResultRows({ results }: { results: ResultSnapshot[] }) {
  const { theme } = useTheme();
  const router = useRouter();
  return <>{[...results].sort((a, b) => b.completionTimestamp - a.completionTimestamp).map((result) =>
    <Pressable key={result.resultId} accessibilityRole="button" onPress={() => router.push({ pathname: '/results', params: { id: result.resultId } })}
      style={[styles.result, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Ionicons name={result.outcome === 'victory' ? 'checkmark-circle-outline' : 'close-circle-outline'} size={24} color={result.outcome === 'victory' ? theme.primaryAccent : theme.rewardAccent} />
      <View style={{ flex: 1 }}><Text style={[styles.cardTitle, { color: theme.primaryText }]}>{result.outcome === 'victory' ? 'Victory' : 'Failure'} · {result.mode === 'daily' ? 'Daily' : 'Practice'}</Text>
        <Text style={[styles.small, { color: theme.secondaryText }]}>{result.difficulty} · {new Date(result.completionTimestamp).toLocaleDateString()}</Text></View>
      <Text style={[styles.cardTitle, { color: theme.primaryText }]}>{result.finalScore.toLocaleString()} · {result.starRating}★</Text>
    </Pressable>)}</>;
}

function Bars({ title, start, end, attempts, accuracy = false, weekly = false, today }: { title: string; start: string; end: string; attempts: AnalyticsAttempt[]; accuracy?: boolean; weekly?: boolean; today?: string }) {
  const { theme } = useTheme();
  const [selected, setSelected] = useState<string | null>(null);
  const buckets = performanceBuckets(attempts, start, end);
  const values = buckets.map((bucket) => accuracy ? bucket.accuracy : bucket.solved);
  const max = accuracy ? 100 : Math.max(1, ...values.map((v) => v ?? 0));
  return <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
    <Text style={[styles.sectionTitle, { color: theme.primaryText }]}>{title}</Text>
    <View style={styles.chart} accessibilityLabel={`${title}. ${buckets.map((bucket, index) => `${bucket.start} to ${bucket.end}: ${values[index] === null ? 'unavailable' : values[index]}`).join(', ')}`}>
      {buckets.map((bucket, index) => <Pressable key={bucket.start} accessibilityRole="button" accessibilityLabel={`${bucket.start} to ${bucket.end}: ${values[index] === null ? 'no accuracy data' : `${values[index]}${accuracy ? '%' : ' solved'}`}`}
        onPress={() => setSelected(`${bucket.start}${bucket.start === bucket.end ? '' : ` to ${bucket.end}`}: ${values[index] === null ? 'No data' : `${values[index]}${accuracy ? '%' : ' solved'}`}`)} style={styles.barTouch}>
        <View style={[styles.barTrack, { backgroundColor: theme.tileBackground }]}><AnimatedBar fraction={(values[index] ?? 0) / max} color={weekly && bucket.start === today ? theme.secondaryMint : theme.primaryAccent} /></View>
        <Text style={[styles.barLabel, { color: theme.secondaryText }]}>{weekly ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'][index] : bucket.start.slice(5)}</Text>
      </Pressable>)}
    </View>
    <Text style={[styles.small, { color: theme.secondaryText }]}>{selected ?? (accuracy ? 'Tap a bar for weighted accuracy.' : weekly ? 'Bars count unique puzzles per day; replays can appear on multiple days.' : 'Tap a bar for its date and value.')}</Text>
  </View>;
}

export function StatisticsDashboard() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data, error, today, refresh } = useStatisticsDashboard();
  const [period, setPeriod] = useState<Period>('all');
  const [chart, setChart] = useState<'solved' | 'accuracy'>('solved');
  const reducedMotion = useEffectiveReducedMotion();
  const [entrance] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [filterOpacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!reducedMotion) Animated.timing(entrance, { toValue: 1, duration: 280, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [entrance, reducedMotion]);
  const summary = data ? metrics(data.analytics, data.ledger, period, today) : null;
  const allSummary = data ? metrics(data.analytics, data.ledger, 'all', today) : null;
  const week = currentWeek(today);
  const weekly = data ? new Set(data.analytics.attempts.filter((a) => a.won && a.date >= week[0] && a.date <= today).map((a) => a.puzzle)).size : 0;
  const availableDates = summary?.attempts.map((a) => a.date).sort() ?? [];
  const start = periodStart(period, today) ?? availableDates[0] ?? addCalendarDays(today, -6);
  return <View style={[styles.screen, { backgroundColor: theme.background }]}>
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 90 }]}>
      <Animated.View style={{ opacity: entrance, transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
        <Text style={[styles.title, { color: theme.primaryText }]}>Your statistics</Text>
        <Text style={[styles.body, { color: theme.secondaryText }]}>Small improvements. Remarkable progress.</Text>
        {error ? <Pressable onPress={refresh} accessibilityRole="button"><Text accessibilityRole="alert" style={{ color: theme.error }}>{error} Tap to retry.</Text></Pressable> : null}
        <View style={[styles.segment, { backgroundColor: theme.surface }]}>
          {periods.map((item) => <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: item.value === period }}
            onPress={() => {
              setPeriod(item.value);
              if (!reducedMotion) {
                filterOpacity.setValue(0.65);
                Animated.timing(filterOpacity, { toValue: 1, duration: 160, useNativeDriver: Platform.OS !== 'web' }).start();
              }
            }} style={[styles.segmentItem, item.value === period && { backgroundColor: theme.tileBackground }]}>
            <Text style={[styles.small, { color: item.value === period ? theme.primaryAccent : theme.secondaryText }]}>{item.label}</Text></Pressable>)}
        </View>
        {!data || !summary ? !error && <Text style={[styles.body, { color: theme.secondaryText }]}>Loading statistics…</Text> : <Animated.View style={{ opacity: filterOpacity }}>
          {summary.partial ? <Text style={[styles.small, { color: theme.secondaryText }]}>Partial history: older attempts may be missing. Charts and breakdowns show recorded games; lifetime totals include available legacy data.</Text> : null}
          <View style={styles.summaryGrid}>
            <MetricCard label="Puzzles solved" value={summary.solved} icon="checkmark-circle-outline" iconColor={theme.primaryAccent} />
            <MetricCard label="Best score" value={summary.bestScore} icon="trophy-outline" iconColor={theme.purpleAccent} />
            <MetricCard label="Win rate" value={summary.winRate} suffix="%" icon="radio-button-on-outline" iconColor={theme.primaryAccent} />
            <MetricCard label={period === 'all' ? 'Best streak' : 'Best streak in period'} value={summary.bestStreak} suffix={summary.bestStreak === 1 ? ' day' : ' days'} icon="flame-outline" iconColor={theme.rewardAccent} />
          </View>
          {summary.winRate === null ? <Text style={[styles.small, { color: theme.secondaryText }]}>Win rate and accuracy appear after recorded attempts.</Text> : null}
          <Bars title={`Weekly activity · ${weekly} unique solved this calendar week`} start={week[0]} end={week[6]} today={today} weekly attempts={data.analytics.attempts.filter((a) => a.date <= today)} />
          <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: theme.primaryText }]}>Performance</Text>
            <View style={styles.row}>{(['solved', 'accuracy'] as const).map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: chart === item }} onPress={() => setChart(item)} style={styles.choice}>
              <Text style={{ color: chart === item ? theme.primaryAccent : theme.secondaryText }}>{item === 'solved' ? 'Solved' : 'Accuracy'}</Text></Pressable>)}</View></View>
          <Text style={[styles.small, { color: theme.secondaryText }]}>Recorded wins: {summary.wins} · losses: {summary.losses} · weighted accuracy: {summary.accuracy === null ? '—' : `${summary.accuracy}%`}</Text>
          <Bars title={chart === 'solved' ? 'Solved by date' : 'Weighted accuracy by date'} start={start} end={today} attempts={summary.attempts} accuracy={chart === 'accuracy'} />
          {period !== '7' ? <Text style={[styles.small, { color: theme.secondaryText }]}>Bars group consecutive dates; tap for the complete range.</Text> : null}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}><Text style={[styles.sectionTitle, { color: theme.primaryText }]}>By difficulty</Text>
            {(['easy', 'medium', 'hard'] as const).map((difficulty) => {
              const rows = summary.attempts.filter((a) => a.difficulty === difficulty); const wins = rows.filter((a) => a.won);
              const accent = difficulty === 'easy' ? theme.easyAccent : difficulty === 'medium' ? theme.mediumAccent : theme.hardAccent;
              return <View key={difficulty}><Text style={[styles.body, { color: accent }]}>{difficulty.toUpperCase()}</Text>
                <Text style={[styles.small, { color: theme.secondaryText }]}>{rows.length ? `${new Set(wins.map((a) => a.puzzle)).size} solved · ${wins.length} wins · best ${Math.max(0, ...wins.map((a) => a.score)).toLocaleString()} · ${Math.round(wins.length / rows.length * 100)}% win rate` : 'No recorded games yet'}</Text>
              </View>;
            })}</View>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}><Text style={[styles.sectionTitle, { color: theme.primaryText }]}>By mode</Text>
            <View style={styles.row}>{(['daily', 'practice'] as const).map((mode) => {
              const wins = summary.attempts.filter((a) => a.mode === mode && a.won);
              const solved = new Set(wins.map((a) => a.puzzle));
              const ledger = mode === 'daily' && period === 'all' ? Object.values(data.ledger) : [];
              ledger.forEach((entry) => solved.add(`daily:${entry.date}`));
              const best = Math.max(0, ...wins.map((a) => a.score), ...ledger.map((entry) => entry.bestScore ?? 0));
              return <View key={mode} style={{ flex: 1 }}><Text style={[styles.body, { color: theme.primaryText }]}>{mode === 'daily' ? 'Daily challenges' : 'Practice puzzles'}</Text>
                <Text style={[styles.small, { color: theme.secondaryText }]}>{solved.size} solved{'\n'}{wins.length} recorded wins{'\n'}Best {best.toLocaleString()}</Text></View>;
            })}</View></View>
          <View style={styles.sectionHeader}><View><Text style={[styles.sectionTitle, { color: theme.primaryText }]}>Achievements</Text><Text style={[styles.small, { color: theme.secondaryText }]}>{data.achievements.filter((item) => ACHIEVEMENT_DEFINITIONS.some((definition) => definition.id === item.id)).length} of 12 unlocked</Text></View>
            <Pressable accessibilityRole="button" onPress={() => router.push('/achievements')} style={styles.choice}><Text style={{ color: theme.primaryAccent }}>View all</Text></Pressable></View>
          <Achievements earned={data.achievements} preview solved={allSummary?.solved} bestStreak={allSummary?.bestStreak} bestScore={allSummary?.bestScore} />
          <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: theme.primaryText }]}>Recent games</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/history')} style={styles.choice}><Text style={{ color: theme.primaryAccent }}>View all</Text></Pressable></View>
          {data.results.length ? <ResultRows results={[...data.results].sort((a, b) => b.completionTimestamp - a.completionTimestamp).slice(0, 5)} /> :
            <><Text style={[styles.body, { color: theme.secondaryText }]}>Your progress starts with one puzzle.</Text>
              <Pressable onPress={() => router.push('/practice')} accessibilityRole="button" style={[styles.play, { backgroundColor: theme.primaryAccent }]}><Text style={{ color: theme.primaryButtonText }}>Play a puzzle</Text></Pressable></>}
        </Animated.View>}
      </Animated.View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 6 },
  small: { fontFamily: 'Inter_500Medium', fontSize: 11, marginTop: 4 },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 4, marginTop: 16 },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  summary: { width: '48%', flexGrow: 1, minHeight: 87, borderWidth: 1, borderRadius: 17, padding: 14 },
  value: { fontFamily: 'Inter_700Bold', fontSize: 27, marginTop: 6, fontVariant: ['tabular-nums'] },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, marginTop: 16 },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 16 }, cardTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  sectionHeader: { marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row' }, choice: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  chart: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  barTouch: { flex: 1, minHeight: 120, alignItems: 'center', justifyContent: 'flex-end' },
  barTrack: { height: 85, width: 22, borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 6 }, barLabel: { fontFamily: 'Inter_400Regular', fontSize: 9, marginTop: 6 },
  result: { minHeight: 68, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, padding: 12 },
  play: { minHeight: 48, borderRadius: 14, marginTop: 12, justifyContent: 'center', alignItems: 'center' },
});
