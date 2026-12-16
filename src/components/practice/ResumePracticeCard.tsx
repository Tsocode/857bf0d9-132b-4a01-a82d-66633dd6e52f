import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Difficulty } from '@/src/game/types';
import { useTheme } from '@/src/theme/ThemeProvider';

export function ResumePracticeCard({ difficulty, objectives, moves, onResume, onStartNew }: {
  difficulty: Difficulty;
  objectives: number;
  moves: number;
  onResume: () => void;
  onStartNew: () => void;
}) {
  const { theme } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: theme.purpleIconBackground }]}>
          <Ionicons name="play-circle-outline" size={22} color={theme.purpleAccent} />
        </View>
        <View style={styles.text}>
          <Text style={[styles.title, { color: theme.primaryText }]}>Continue your puzzle</Text>
          <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
            Saved {difficulty[0].toUpperCase() + difficulty.slice(1)} · {objectives} objectives · {moves} moves
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={onResume} style={[styles.resume, { backgroundColor: theme.primaryAccent }]}>
          <Text style={[styles.resumeText, { color: theme.primaryButtonText }]}>Resume</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onStartNew} style={[styles.newButton, { borderColor: theme.border }]}>
          <Text style={[styles.newText, { color: theme.secondaryText }]}>Start new puzzle</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  text: { marginLeft: 12 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 15 },
  subtitle: { marginTop: 3, fontFamily: 'Inter_400Regular', fontSize: 12 },
  actions: { marginTop: 12, flexDirection: 'row', gap: 10 },
  resume: { height: 44, flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  resumeText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  newButton: { height: 44, flex: 1, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  newText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
