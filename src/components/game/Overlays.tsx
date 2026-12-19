import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';

export function SelectionPanel({ sum, target, onSubmit, showTotal = true }: { sum: number; target: number; onSubmit: () => void; showTotal?: boolean }) {
  const { theme } = useTheme();
  const reached = sum === target;
  const exceeded = sum > target;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Submit selected path"
      onPress={onSubmit}
      style={[
        styles.selection,
        {
          backgroundColor: theme.surface,
          borderColor: reached ? theme.primaryAccent : theme.border,
        },
      ]}
    >
      {showTotal ? (
        <>
          {reached ? (
            <Text style={[styles.selectionLabel, { color: theme.primaryAccent }]}>Submit · Target reached!</Text>
          ) : (
            <Text style={[styles.selectionLabel, { color: theme.secondaryText }]}>Submit · Current sum:</Text>
          )}
          <Text style={[styles.selectionValue, { color: exceeded ? theme.error : theme.primaryText }]}>
            {sum} / {target}
          </Text>
        </>
      ) : (
        <Text style={[styles.selectionLabel, { color: theme.secondaryText }]}>Submit selected path</Text>
      )}
    </Pressable>
  );
}

export function PauseModal({ visible, onResume, onRestart, onHome }: {
  visible: boolean;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onResume}>
      <View style={styles.backdrop}>
        <View style={[styles.modal, { backgroundColor: theme.elevatedSurface, borderColor: theme.border }]}>
          <Text style={[styles.modalTitle, { color: theme.primaryText }]}>Game paused</Text>
          <Pressable accessibilityRole="button" onPress={onResume} style={[styles.action, { backgroundColor: theme.primaryAccent }]}>
            <Text style={[styles.actionText, { color: theme.primaryButtonText }]}>Resume</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onRestart} style={[styles.action, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.actionText, { color: theme.primaryText }]}>Restart puzzle</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onHome} style={[styles.action, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.actionText, { color: theme.primaryText }]}>Return home</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export function ResultOverlay({ status, score, objectives, moves, onHome, onAgain, onRetry, againLabel = 'Play again' }: {
  status: 'victory' | 'failure';
  score: number;
  objectives: number;
  moves: number;
  onHome: () => void;
  onAgain: () => void;
  onRetry: () => void;
  againLabel?: string;
}) {
  const { theme } = useTheme();
  const victory = status === 'victory';
  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={[styles.modal, { backgroundColor: theme.elevatedSurface, borderColor: victory ? theme.primaryAccent : theme.rewardAccent }]}>
          <Text style={[styles.modalTitle, { color: victory ? theme.primaryAccent : theme.rewardAccent }]}>
            {victory ? 'Puzzle complete!' : 'Almost there'}
          </Text>
          <Text style={[styles.resultValue, { color: theme.primaryText }]}>Final score: {score}</Text>
          <Text style={[styles.resultText, { color: theme.secondaryText }]}>Objectives: {objectives}</Text>
          {victory ? <Text style={[styles.resultText, { color: theme.secondaryText }]}>Moves remaining: {moves}</Text> : null}
          {victory ? (
            <Pressable accessibilityRole="button" onPress={onAgain} style={[styles.action, { backgroundColor: theme.primaryAccent }]}>
              <Text style={[styles.actionText, { color: theme.primaryButtonText }]}>{againLabel}</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" onPress={onRetry} style={[styles.action, { backgroundColor: theme.rewardAccent }]}>
              <Text style={[styles.actionText, { color: theme.primaryButtonText }]}>Try again</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" onPress={onHome} style={[styles.action, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.actionText, { color: theme.primaryText }]}>Return home</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  selection: { height: 52, marginTop: 16, borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectionLabel: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  selectionValue: { fontFamily: 'Inter_700Bold', fontSize: 20, fontVariant: ['tabular-nums'] },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(5, 10, 20, 0.72)', paddingHorizontal: 32 },
  modal: { width: '100%', maxWidth: 360, borderRadius: 24, borderWidth: 1, padding: 20 },
  modalTitle: { marginBottom: 18, fontFamily: 'Inter_700Bold', fontSize: 20, textAlign: 'center' },
  action: { height: 52, marginTop: 10, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  resultValue: { marginBottom: 6, fontFamily: 'Inter_700Bold', fontSize: 18, textAlign: 'center' },
  resultText: { marginTop: 4, fontFamily: 'Inter_500Medium', fontSize: 14, textAlign: 'center' },
});
