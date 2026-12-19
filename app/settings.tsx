import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Difficulty } from '@/src/game/types';
import { resetGameProgress } from '@/src/storage/resetProgress';
import { DEFAULT_PREFERENCES, loadPreferences } from '@/src/storage/preferences';
import { recoverInterruptedProgressReset } from '@/src/storage/progressWrites';
import { recoverPendingTerminalGames } from '@/src/storage/analytics';
import { useTheme } from '@/src/theme/ThemeProvider';
import { BRAND } from '@/src/theme/config';

const themeModes = [
  { value: 'light', label: 'Light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline' },
  { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
] as const;

const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

type SettingsDialog = {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
};

export default function SettingsScreen() {
  const { theme, themeMode, preferences, updatePreferences, setThemeMode, preferenceError, clearPreferenceError } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [resettingProgress, setResettingProgress] = useState(false);
  const [dialog, setDialog] = useState<SettingsDialog | null>(null);

  const update = async (patch: Parameters<typeof updatePreferences>[0]) => {
    try {
      await updatePreferences(patch);
      clearPreferenceError();
    } catch {
      setDialog({ title: 'Could not save setting', message: 'Please try again. Your current setting has been kept.' });
    }
  };

  const retryRecovery = async () => {
    try {
      await recoverInterruptedProgressReset();
      await recoverPendingTerminalGames();
      const saved = await loadPreferences();
      await updatePreferences(saved);
      clearPreferenceError();
      setDialog({ title: 'Recovery complete', message: 'Saved preferences and progress are ready to use.' });
    } catch (failure) {
      console.error('Unable to retry saved progress recovery', failure);
      setDialog({ title: 'Recovery still needs attention', message: 'Saved progress or preferences could not be recovered. Check storage and try again.' });
    }
  };

  const resetSettings = () => {
    setDialog({
      title: 'Reset settings?',
      message: 'Your appearance, sound, haptics, and practice preferences will return to their defaults. Game progress will not be changed.',
      confirmLabel: 'Reset settings',
      destructive: true,
      onConfirm: () => { void updatePreferences(DEFAULT_PREFERENCES).catch(() => {
        setDialog({ title: 'Reset failed', message: 'Settings could not be reset. Please try again.' });
      }); },
    });
  };

  const confirmProgressReset = () => {
    setDialog({
      title: 'Reset all progress?',
      message: 'This permanently removes statistics, results, achievements, daily records, and saved puzzles from this device. Your settings will be kept.',
      confirmLabel: 'Delete progress',
      destructive: true,
      onConfirm: () => {
        setResettingProgress(true);
        resetGameProgress().then(() => {
          setDialog({ title: 'Progress reset', message: 'Your game progress was removed from this device.' });
        }).catch((failure) => {
          console.error('Unable to reset game progress', failure);
          setDialog({ title: 'Reset failed', message: 'Progress could not be completely reset. The app will retry recovery next time it opens.' });
        }).finally(() => setResettingProgress(false));
      },
    });
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={24} color={theme.primaryText} />
        </Pressable>
        <Text style={[styles.heading, { color: theme.primaryText }]}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>
        <Text style={[styles.intro, { color: theme.secondaryText }]}>Make {BRAND.name} feel right for you.</Text>

        <Section title="APPEARANCE">
          <Text style={[styles.settingTitle, { color: theme.primaryText }]}>Theme</Text>
          <Text style={[styles.description, { color: theme.secondaryText }]}>Choose light, dark or system appearance.</Text>
          <View style={styles.themeOptions}>
            {themeModes.map((item) => {
              const selected = themeMode === item.value;
              return (
                <Pressable
                  key={item.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${item.label} theme`}
                  onPress={() => { void setThemeMode(item.value).catch(() => setDialog({ title: 'Could not save theme', message: 'Please try again.' })); }}
                  style={[styles.themeOption, {
                    borderColor: selected ? theme.primaryAccent : theme.border,
                    backgroundColor: selected ? theme.selectedSurface : theme.elevatedSurface,
                  }]}
                >
                  <Ionicons name={item.icon} size={19} color={selected ? theme.primaryAccent : theme.secondaryText} />
                  <Text style={[styles.themeLabel, { color: theme.primaryText }]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.settingTitle, { color: theme.primaryText, marginTop: 18 }]}>Visual style</Text>
          <Text style={[styles.description, { color: theme.secondaryText }]}>Pick colorful Blast or the calmer Classic style.</Text>
          <View style={styles.themeOptions}>
            {(['blast', 'classic'] as const).map((style) => {
              const selected = preferences.visualStyle === style;
              return (
                <Pressable
                  key={style}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${style === 'blast' ? 'Blast' : 'Classic'} visual style`}
                  onPress={() => { void update({ visualStyle: style }); }}
                  style={[styles.themeOption, {
                    borderColor: selected ? theme.primaryAccent : theme.border,
                    backgroundColor: selected ? theme.selectedSurface : theme.elevatedSurface,
                  }]}
                >
                  <Ionicons name={style === 'blast' ? 'sparkles-outline' : 'grid-outline'} size={19} color={selected ? theme.primaryAccent : theme.secondaryText} />
                  <Text style={[styles.themeLabel, { color: theme.primaryText }]}>{style === 'blast' ? 'Blast' : 'Classic'}</Text>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="GAMEPLAY">
          <View style={[styles.row, styles.rowDivider, { borderBottomColor: theme.border }]}>
            <SettingCopy title="Practice difficulty" description="Starting difficulty for new practice puzzles." color={theme.primaryText} secondary={theme.secondaryText} />
          </View>
          <View style={styles.difficultyOptions}>
            {difficulties.map((difficulty) => (
              <Pressable
                key={difficulty}
                accessibilityRole="button"
                accessibilityState={{ selected: preferences.practiceDifficulty === difficulty }}
                onPress={() => { void update({ practiceDifficulty: difficulty }); }}
                style={[styles.difficultyOption, {
                  borderColor: preferences.practiceDifficulty === difficulty ? theme.primaryAccent : theme.border,
                  backgroundColor: preferences.practiceDifficulty === difficulty ? theme.selectedSurface : theme.elevatedSurface,
                }]}
              >
                <Text style={[styles.difficultyLabel, { color: theme.primaryText }]}>{difficulty[0].toUpperCase() + difficulty.slice(1)}</Text>
              </Pressable>
            ))}
          </View>
          <PreferenceRow title="Confirm before restart" description="Ask before restarting an active puzzle." value={preferences.confirmRestart} onChange={(value) => update({ confirmRestart: value })} />
          <PreferenceRow title="Show selection total" description="Display the sum of selected tiles." value={preferences.showSelectionTotal} onChange={(value) => update({ showSelectionTotal: value })} />
        </Section>

        <Section title="FEEDBACK">
          <PreferenceRow title="Sound effects" description="Play quiet, local game sounds." value={preferences.soundEnabled} onChange={(value) => update({ soundEnabled: value })} />
          <PreferenceRow title="Haptic feedback" description="Use vibration for game interactions." value={preferences.hapticsEnabled} onChange={(value) => update({ hapticsEnabled: value })} />
          <PreferenceRow title="Reduce motion" description="Use simpler transitions and animations." value={preferences.reduceMotion} onChange={(value) => update({ reduceMotion: value })} last />
        </Section>

        {preferenceError ? (
          <Pressable accessibilityRole="button" onPress={() => { void retryRecovery(); }} style={[styles.errorCard, { borderColor: theme.destructiveAccent }]}>
            <Text style={[styles.errorText, { color: theme.destructiveAccent }]}>{preferenceError} Tap to retry.</Text>
          </Pressable>
        ) : null}

        <Section title="HELP & INFORMATION">
          <NavigationRow title={BRAND.premiumName} description="Optional permanent ad removal. One-time purchase, no subscription." onPress={() => router.push('/premium' as never)} />
          <NavigationRow title="Replay tutorial" description="Practice the controls without affecting your progress." onPress={() => router.push('/onboarding?replay=1' as never)} />
          <NavigationRow title="How to play" description="Learn the basics and controls." onPress={() => router.push('/how-to-play' as never)} />
          <NavigationRow title="Privacy" description={`What ${BRAND.name} stores on this device.`} onPress={() => router.push('/privacy' as never)} />
          <NavigationRow title={`About ${BRAND.name}`} description="App information and acknowledgements." onPress={() => router.push('/about' as never)} last />
        </Section>

        <Section title="DATA">
          <Pressable accessibilityRole="button" onPress={resetSettings} style={[styles.actionRow, { borderBottomColor: theme.border }]}>
            <View style={styles.copy}>
              <Text style={[styles.settingTitle, { color: theme.primaryText }]}>Reset settings</Text>
              <Text style={[styles.description, { color: theme.secondaryText }]}>Restore default preferences only.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.secondaryText} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: resettingProgress }} disabled={resettingProgress} onPress={confirmProgressReset} style={styles.actionRow}>
            <View style={styles.copy}>
              <Text style={[styles.settingTitle, { color: theme.destructiveAccent }]}>Reset game progress</Text>
              <Text style={[styles.description, { color: theme.secondaryText }]}>Delete stats, achievements, and saved puzzles.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.destructiveAccent} />
          </Pressable>
        </Section>
      </ScrollView>
      <Modal visible={dialog !== null} transparent animationType="fade" onRequestClose={() => setDialog(null)}>
        <View style={styles.backdrop}>
          <View accessibilityRole="alert" style={[styles.dialog, { backgroundColor: theme.elevatedSurface, borderColor: theme.border }]}>
            <Text style={[styles.dialogTitle, { color: theme.primaryText }]}>{dialog?.title}</Text>
            <Text style={[styles.dialogMessage, { color: theme.secondaryText }]}>{dialog?.message}</Text>
            <View style={styles.dialogActions}>
              {dialog?.onConfirm ? (
                <Pressable accessibilityRole="button" onPress={() => setDialog(null)} style={[styles.dialogButton, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Text style={[styles.dialogButtonText, { color: theme.primaryText }]}>Cancel</Text>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const confirm = dialog?.onConfirm;
                  setDialog(null);
                  confirm?.();
                }}
                style={[styles.dialogButton, { backgroundColor: dialog?.destructive ? theme.destructiveAccent : theme.primaryAccent }]}
              >
                <Text style={[styles.dialogButtonText, { color: dialog?.destructive ? '#FFFFFF' : theme.primaryButtonText }]}>
                  {dialog?.onConfirm ? dialog.confirmLabel : 'Got it'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: theme.secondaryText }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
    </View>
  );
}

function SettingCopy({ title, description, color, secondary }: { title: string; description: string; color: string; secondary: string }) {
  return (
    <View style={styles.copy}>
      <Text style={[styles.settingTitle, { color }]}>{title}</Text>
      <Text style={[styles.description, { color: secondary }]}>{description}</Text>
    </View>
  );
}

function PreferenceRow({ title, description, value, onChange, last = false }: { title: string; description: string; value: boolean; onChange: (value: boolean) => void; last?: boolean }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.row, !last && styles.rowDivider, !last && { borderBottomColor: theme.border }]}>
      <SettingCopy title={title} description={description} color={theme.primaryText} secondary={theme.secondaryText} />
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={title}
        accessibilityHint={description}
        accessibilityState={{ checked: value }}
        hitSlop={9}
        onPress={() => onChange(!value)}
        style={[styles.toggle, { backgroundColor: value ? theme.primaryAccent : theme.border }]}
      >
        <View style={[styles.toggleThumb, { backgroundColor: theme.surface, alignSelf: value ? 'flex-end' : 'flex-start' }]} />
      </Pressable>
    </View>
  );
}

function NavigationRow({ title, description, onPress, last = false }: { title: string; description: string; onPress: () => void; last?: boolean }) {
  const { theme } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.actionRow, !last && styles.rowDivider, !last && { borderBottomColor: theme.border }]}>
      <SettingCopy title={title} description={description} color={theme.primaryText} secondary={theme.secondaryText} />
      <Ionicons name="chevron-forward" size={20} color={theme.secondaryText} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { height: 60, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: 'Inter_700Bold', fontSize: 28, lineHeight: 34 },
  content: { width: '100%', maxWidth: 568, alignSelf: 'center', paddingHorizontal: 24 },
  intro: { fontFamily: 'Inter_400Regular', fontSize: 14, marginBottom: 2 },
  section: { marginTop: 24 },
  sectionLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11, letterSpacing: 0.9, marginBottom: 9, marginLeft: 2 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16 },
  settingTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 19 },
  description: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17, marginTop: 2 },
  themeOptions: { flexDirection: 'row', gap: 9, marginTop: 14 },
  themeOption: { flex: 1, minHeight: 64, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 5 },
  themeLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth },
  copy: { flex: 1 },
  toggle: { width: 46, height: 26, borderRadius: 13, padding: 3, justifyContent: 'center' },
  toggleThumb: { width: 20, height: 20, borderRadius: 10 },
  difficultyOptions: { flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 4 },
  difficultyOption: { minHeight: 44, flex: 1, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  difficultyLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  actionRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 },
  errorCard: { borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 16 },
  errorText: { fontFamily: 'Inter_500Medium', fontSize: 13, lineHeight: 18 },
  backdrop: { flex: 1, padding: 24, backgroundColor: 'rgba(5, 10, 20, 0.72)', justifyContent: 'center', alignItems: 'center' },
  dialog: { width: '100%', maxWidth: 380, borderRadius: 20, borderWidth: 1, padding: 20 },
  dialogTitle: { fontFamily: 'Inter_700Bold', fontSize: 18, lineHeight: 24 },
  dialogMessage: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, marginTop: 10 },
  dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 20 },
  dialogButton: { minWidth: 96, minHeight: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dialogButtonText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
