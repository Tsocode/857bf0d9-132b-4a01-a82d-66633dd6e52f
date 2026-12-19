import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { PressableScale } from '@/src/components/ui/PressableScale';
import { ACHIEVEMENT_DEFINITIONS } from '@/src/game/achievementDefinitions';
import type { Achievement } from '@/src/game/daily';
import { useTheme } from '@/src/theme/ThemeProvider';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';

type Definition = typeof ACHIEVEMENT_DEFINITIONS[number];

export function Achievements({ earned, preview = false, solved = 0, bestStreak = 0, bestScore = 0 }: { earned: Achievement[]; preview?: boolean; solved?: number; bestStreak?: number; bestScore?: number }) {
  const { theme } = useTheme();
  const { fontScale } = useWindowDimensions();
  const [detail, setDetail] = useState<Definition | null>(null);
  const reducedMotion = useEffectiveReducedMotion();
  const sorted = [...earned].sort((a, b) => b.unlockedAt - a.unlockedAt);
  const ids = new Set(earned.map((entry) => entry.id));
  const ordered = preview
    ? [...sorted.map((entry) => ACHIEVEMENT_DEFINITIONS.find((item) => item.id === entry.id)).filter((item): item is Definition => !!item),
      ...ACHIEVEMENT_DEFINITIONS.filter((item) => !ids.has(item.id))].slice(0, 3)
    : ACHIEVEMENT_DEFINITIONS;
  const unlocked = detail ? earned.find((entry) => entry.id === detail.id) : undefined;
  const progress: Record<string, string> = {
    'puzzle-pro': `${Math.min(solved, 25)} of 25 puzzles`,
    'century-club': `${Math.min(solved, 100)} of 100 puzzles`,
    momentum: `${Math.min(bestStreak, 3)} of 3 days`,
    'on-a-roll': `${Math.min(bestStreak, 7)} of 7 days`,
    unstoppable: `${Math.min(bestStreak, 14)} of 14 days`,
    'daily-master': `${Math.min(bestStreak, 30)} of 30 days`,
    'high-roller': `Best score: ${bestScore.toLocaleString()} of 2,500`,
  };
  return (
    <>
      <View style={styles.grid}>
        {ordered.map((item) => {
          const isUnlocked = ids.has(item.id);
          return (
            <PressableScale key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name}, ${isUnlocked ? 'unlocked' : 'locked'}`}
              onPress={() => setDetail(item)} style={[styles.tile, { width: fontScale > 1.3 && !preview ? '48%' : '31.5%', backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={[styles.icon, { backgroundColor: isUnlocked ? theme.victorySurface : theme.tileBackground }]}>
                <Ionicons name={item.icon} size={26} color={isUnlocked ? theme.primaryAccent : theme.inactiveIcons} />
              </View>
              <Text style={[styles.name, { color: theme.primaryText }]}>{item.name}</Text>
              <Text style={[styles.status, { color: theme.secondaryText }]}>{isUnlocked ? 'Unlocked' : 'Locked'}</Text>
            </PressableScale>
          );
        })}
      </View>
      <Modal visible={!!detail} transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={() => setDetail(null)}>
        <View style={styles.backdrop}>
          <View style={[styles.modal, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {detail ? <View style={[styles.largeIcon, { backgroundColor: unlocked ? theme.victorySurface : theme.tileBackground }]}><Ionicons name={detail.icon} size={52} color={unlocked ? theme.primaryAccent : theme.inactiveIcons} /></View> : null}
            <Text style={[styles.title, { color: theme.primaryText }]}>{detail?.name}</Text>
            <Text style={[styles.body, { color: theme.secondaryText }]}>{detail?.description}</Text>
            <Text style={[styles.body, { color: theme.secondaryText }]}>{unlocked ? `Unlocked ${new Date(unlocked.unlockedAt).toLocaleDateString()}` : 'Locked — keep going!'}</Text>
            {detail && progress[detail.id] ? <Text style={[styles.body, { color: theme.secondaryText }]}>{progress[detail.id]}</Text> : null}
            <Pressable accessibilityRole="button" onPress={() => setDetail(null)} style={[styles.close, { backgroundColor: theme.primaryAccent }]}>
              <Text style={{ color: theme.primaryButtonText, fontFamily: 'Inter_700Bold' }}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: '2.75%', rowGap: 10, marginTop: 12 },
  tile: { minHeight: 112, borderWidth: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center', padding: 8 },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  largeIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: 'Inter_600SemiBold', fontSize: 11, marginTop: 6, textAlign: 'center' },
  status: { fontFamily: 'Inter_400Regular', fontSize: 10, marginTop: 3 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: { width: '100%', maxWidth: 470, borderRadius: 24, borderWidth: 1, padding: 24, alignItems: 'center' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 22, marginTop: 12, textAlign: 'center' },
  body: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, marginTop: 10, textAlign: 'center' },
  close: { width: '100%', minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
});
