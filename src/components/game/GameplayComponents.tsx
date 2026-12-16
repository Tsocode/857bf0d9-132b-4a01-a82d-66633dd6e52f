import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import type { Difficulty, Mode, PuzzleGameState } from '@/src/game/types';

export function GameHeader({ mode, difficulty, onBack, onPause }: {
  mode: Mode;
  difficulty: Difficulty;
  onBack: () => void;
  onPause: () => void;
}) {
  const { theme } = useTheme();
  return (
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={[styles.headerButton, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="chevron-back" size={24} color={theme.primaryText} />
      </Pressable>
      <View style={styles.headerCenter}>
        <Text style={[styles.title, { color: theme.primaryText }]}>{mode === 'daily' ? 'Daily Challenge' : 'Practice'}</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>{difficulty[0].toUpperCase() + difficulty.slice(1)}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Pause puzzle" onPress={onPause} style={[styles.headerButton, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="pause" size={22} color={theme.primaryText} />
      </Pressable>
    </View>
  );
}

export function GameStats({ state }: { state: PuzzleGameState }) {
  const { theme } = useTheme();
  const completed = state.objectives.filter((objective) => objective.completed).length;
  const moveColor = state.movesRemaining === 1 ? theme.error : state.movesRemaining <= 2 ? theme.rewardAccent : theme.primaryText;
  return (
    <View style={styles.stats}>
      {[
        { label: 'Score', value: String(state.score) },
        { label: 'Moves left', value: String(state.movesRemaining), valueColor: moveColor },
        { label: 'Objectives', value: `${completed}/${state.objectives.length}` },
      ].map((card) => (
        <View key={card.label} style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.statLabel, { color: theme.secondaryText }]}>{card.label}</Text>
          <Text style={[styles.statValue, { color: card.valueColor ?? theme.primaryText }]}>{card.value}</Text>
        </View>
      ))}
    </View>
  );
}

export function TargetPanel({ target }: { target: number }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.target, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.targetLabel, { color: theme.secondaryText }]}>TARGET SUM</Text>
      <Text style={[styles.targetValue, { color: theme.primaryAccent }]}>{target}</Text>
      <Text style={[styles.targetText, { color: theme.secondaryText }]}>Connect adjacent numbers to reach the target.</Text>
    </View>
  );
}

export function GameControls({ hintsRemaining, onHint, onClear, onRestart }: {
  hintsRemaining: number;
  onHint: () => void;
  onClear: () => void;
  onRestart: () => void;
}) {
  const { theme } = useTheme();
  const controls = [
    { label: `Hint ${hintsRemaining}`, icon: 'bulb-outline' as const, onPress: onHint, color: theme.purpleAccent },
    { label: 'Clear', icon: 'close-circle-outline' as const, onPress: onClear, color: theme.secondaryText },
    { label: 'Restart', icon: 'refresh-outline' as const, onPress: onRestart, color: theme.primaryText },
  ];
  return (
    <View style={styles.controls}>
      {controls.map((control) => (
        <Pressable
          key={control.label}
          accessibilityRole="button"
          accessibilityLabel={control.label}
          onPress={control.onPress}
          style={({ pressed }) => [styles.control, { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name={control.icon} size={20} color={control.color} />
          <Text style={[styles.controlLabel, { color: control.color }]}>{control.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerButton: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerCenter: { alignItems: 'center' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 18, lineHeight: 22 },
  subtitle: { marginTop: 1, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16 },
  stats: { height: 72, marginTop: 20, flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  statLabel: { fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 14 },
  statValue: { marginTop: 3, fontFamily: 'Inter_700Bold', fontSize: 24, lineHeight: 29, fontVariant: ['tabular-nums'] },
  target: { height: 104, marginTop: 16, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  targetLabel: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.2 },
  targetValue: { height: 48, marginTop: 2, fontFamily: 'Inter_700Bold', fontSize: 42, lineHeight: 48, fontVariant: ['tabular-nums'] },
  targetText: { marginTop: 1, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16 },
  controls: { height: 52, marginTop: 16, flexDirection: 'row', gap: 10 },
  control: { flex: 1, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  controlLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
