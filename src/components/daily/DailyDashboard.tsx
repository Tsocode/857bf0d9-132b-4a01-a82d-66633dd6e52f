import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { calendarMonth, dailySeedForDate, EARLIEST_DAILY_DATE, isAvailableDailyDate, localDateString, parseCalendarDate, selectionAfterDayChange } from '@/src/game/calendar';
import { monthlyProgress, streaks, type Achievement, type DailyLedger } from '@/src/game/daily';
import { DIFFICULTIES } from '@/src/game/config';
import { loadDailyData } from '@/src/storage/dailyLedger';
import { loadGameState } from '@/src/storage/gameState';
import { recoverPendingTerminalGames } from '@/src/storage/analytics';
import { useTheme } from '@/src/theme/ThemeProvider';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';
import { hapticFeedback } from '@/src/services/haptics';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const ACHIEVEMENTS: Record<string, string> = {
  'first-step': 'First Step', momentum: 'Momentum', 'on-a-roll': 'On a Roll',
  unstoppable: 'Unstoppable', 'daily-master': 'Daily Master', 'perfect-month': 'Perfect Month',
};
const NATIVE_ANIMATION = Platform.OS !== 'web';
const MILESTONES = new Set(['momentum', 'on-a-roll', 'unstoppable', 'daily-master']);

export function DailyDashboard() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reducedMotion = useEffectiveReducedMotion();
  const [today, setToday] = useState(() => localDateString());
  const [selected, setSelected] = useState(() => localDateString());
  const [month, setMonth] = useState(() => localDateString().slice(0, 7));
  const [ledger, setLedger] = useState<DailyLedger>({});
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [unfinished, setUnfinished] = useState(false);
  const [recoverVictory, setRecoverVictory] = useState(false);
  const [savedDate, setSavedDate] = useState('');
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState(false);
  const [entrance] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [monthOpacity] = useState(() => new Animated.Value(1));
  const [selectionAnimation] = useState(() => new Animated.Value(1));
  const [progressAnimation] = useState(() => new Animated.Value(0));
  const [flameScale] = useState(() => new Animated.Value(1));
  const [buttonScale] = useState(() => new Animated.Value(1));
  const navigating = useRef(false);
  const changingMonth = useRef(false);
  const previousAchievements = useRef<Set<string> | null>(null);
  const previousToday = useRef(today);

  const refresh = useCallback(() => {
    const now = localDateString();
    setToday(now);
    recoverPendingTerminalGames().then(() => loadDailyData()).then((data) => {
      setLedger(data.ledger);
      setAchievements(data.achievements);
      if (!reducedMotion && previousAchievements.current && data.achievements.some(
        (item) => MILESTONES.has(item.id) && !previousAchievements.current?.has(item.id),
      )) {
        Animated.sequence([
          Animated.timing(flameScale, { toValue: 1.12, duration: 250, useNativeDriver: NATIVE_ANIMATION }),
          Animated.timing(flameScale, { toValue: 1, duration: 250, useNativeDriver: NATIVE_ANIMATION }),
        ]).start();
      }
      previousAchievements.current = new Set(data.achievements.map((item) => item.id));
      setHistoryLoaded(true);
      setError(null);
    }).catch(() => {
      setHistoryLoaded(false);
      setError('Daily history could not be loaded. Please try again.');
    });
  }, [flameScale, reducedMotion]);

  useFocusEffect(useCallback(() => {
    navigating.current = false;
    refresh();
  }, [refresh]));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    const timer = setInterval(refresh, 60_000);
    return () => { subscription.remove(); clearInterval(timer); };
  }, [refresh]);

  useEffect(() => {
    const old = previousToday.current;
    if (old !== today) {
      const next = selectionAfterDayChange(old, today, selected, month);
      if (next.selected !== selected) {
        setSelected(next.selected);
        setMonth(next.month);
      }
      previousToday.current = today;
    }
  }, [today, selected, month]);

  useEffect(() => {
    if (!reducedMotion) Animated.timing(entrance, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE_ANIMATION }).start();
  }, [entrance, reducedMotion]);

  useEffect(() => {
    let active = true;
    if (isAvailableDailyDate(selected, today)) {
      loadGameState('daily', dailySeedForDate(selected)).then((game) => {
        if (active) {
          setUnfinished(game?.completionStatus === 'unfinished');
          setRecoverVictory(game?.status === 'victory');
          setSavedDate(selected);
        }
      }).catch(() => {
        if (active) {
          setSavedDate('');
          setError('Saved puzzle could not be loaded.');
        }
      });
    }
    return () => { active = false; };
  }, [selected, today]);

  const [year, monthNumber] = month.split('-').map(Number);
  const dates = calendarMonth(year, monthNumber);
  const monthDate = new Date(year, monthNumber - 1, 1, 12);
  const monthLabel = monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const selectionDate = parseCalendarDate(selected);
  const fullDate = selectionDate?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) ?? selected;
  const available = isAvailableDailyDate(selected, today);
  const completed = !!ledger[selected];
  const future = selected > today;
  const status = !available ? (future ? 'UPCOMING PUZZLE' : 'UNAVAILABLE PUZZLE') : completed ? 'COMPLETED PUZZLE' : selected === today ? "TODAY'S PUZZLE" : 'MISSED PUZZLE';
  const progress = monthlyProgress(ledger, year, monthNumber, today);
  const progressFraction = progress.available ? progress.completed / progress.available : 0;
  useEffect(() => {
    if (reducedMotion) {
      progressAnimation.setValue(progressFraction);
      return;
    }
    const animation = Animated.timing(progressAnimation, { toValue: progressFraction, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [progressAnimation, progressFraction, reducedMotion]);
  const streak = streaks(ledger, today);
  const caption = streak.current === 0 ? 'Start your daily streak.' : streak.current === 1 ? 'Every great streak starts somewhere.' : streak.current < 7 ? 'Keep showing up!' : "You're building momentum!";

  const changeMonth = (delta: number) => {
    const date = new Date(year, monthNumber - 1 + delta, 1, 12);
    const next = localDateString(date).slice(0, 7);
    if (changingMonth.current || next < EARLIEST_DAILY_DATE.slice(0, 7) || next > today.slice(0, 7)) return;
    const update = () => {
      setMonth(next);
      setSelected(next === today.slice(0, 7) ? today : `${next}-01`);
    };
    if (reducedMotion) { update(); return; }
    changingMonth.current = true;
    Animated.timing(monthOpacity, { toValue: 0, duration: 100, useNativeDriver: NATIVE_ANIMATION }).start(({ finished }) => {
      if (!finished) { changingMonth.current = false; return; }
      update();
      changingMonth.current = false;
      Animated.timing(monthOpacity, { toValue: 1, duration: 160, useNativeDriver: NATIVE_ANIMATION }).start();
    });
  };
  const selectDate = (date: string) => {
    if (date === selected) return;
    setSelected(date);
    if (!reducedMotion) {
      selectionAnimation.setValue(0);
      Animated.timing(selectionAnimation, { toValue: 1, duration: 160, useNativeDriver: false }).start();
    }
    void hapticFeedback('light');
  };
  const animateButton = (pressed: boolean) => {
    if (reducedMotion) return;
    Animated.timing(buttonScale, { toValue: pressed ? 0.97 : 1, duration: pressed ? 90 : 150, useNativeDriver: NATIVE_ANIMATION }).start();
  };
  const play = () => {
    if (!available || !historyLoaded || savedDate !== selected || navigating.current) return;
    navigating.current = true;
    const recover = recoverVictory && !completed;
    router.push({ pathname: '/daily-game', params: { date: selected, ...(!recover && (completed || !unfinished) ? { fresh: '1' } : {}) } });
  };
  const card = { backgroundColor: theme.surface, borderColor: theme.border };
  const label = { color: theme.secondaryText };
  const title = { color: theme.primaryText };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 10, paddingBottom: 90 + insets.bottom }]}>
        <Animated.View style={{ opacity: entrance, transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
          <View style={styles.headingRow}>
            <View style={styles.headingText}>
              <Text style={[styles.heading, title]}>Daily challenge</Text>
              <Text style={[styles.subtitle, label]}>Pick a date, then play its puzzle.</Text>
            </View>
            <Pressable onPress={() => setInfo(true)} accessibilityRole="button" accessibilityLabel="How daily challenges work" style={[styles.iconButton, { backgroundColor: theme.elevatedSurface, borderColor: theme.border }]}>
              <Ionicons name="help-circle-outline" size={22} color={theme.secondaryText} />
            </Pressable>
          </View>
          {error ? <Text accessibilityRole="alert" style={{ color: theme.error, marginTop: 12 }}>{error}</Text> : null}
          <View style={[styles.card, styles.streak, card]}>
            <View style={styles.streakRow}>
              <Animated.View style={[styles.flame, { backgroundColor: theme.mediumIllustration, transform: [{ scale: flameScale }] }]}>
                <Ionicons name="flame" size={36} color={theme.streakAccent} />
              </Animated.View>
              <View style={styles.streakText}>
                <Text style={[styles.eyebrow, label]}>CURRENT STREAK</Text>
                <Text style={[styles.streakValue, title]}>{streak.current} {streak.current === 1 ? 'day' : 'days'}</Text>
                <Text style={[styles.caption, { color: theme.streakAccent }]}>{caption}</Text>
              </View>
            </View>
            <Text style={[styles.small, label]}>Personal best: {streak.longest} {streak.longest === 1 ? 'day' : 'days'}</Text>
          </View>
          <View style={[styles.card, card]}>
            <View style={styles.monthHeader}>
              <Pressable accessibilityRole="button" accessibilityLabel="Previous month" accessibilityState={{ disabled: month <= EARLIEST_DAILY_DATE.slice(0, 7) }} onPress={() => changeMonth(-1)} style={styles.arrow}>
                <View style={[styles.arrowIcon, { backgroundColor: theme.elevatedSurface }]}><Ionicons name="chevron-back" size={18} color={month <= EARLIEST_DAILY_DATE.slice(0, 7) ? theme.inactiveIcons : theme.primaryText} /></View>
              </Pressable>
              <Text style={[styles.month, title]}>{monthLabel}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Next month" accessibilityState={{ disabled: month >= today.slice(0, 7) }} onPress={() => changeMonth(1)} style={styles.arrow}>
                <View style={[styles.arrowIcon, { backgroundColor: theme.elevatedSurface }]}><Ionicons name="chevron-forward" size={18} color={month >= today.slice(0, 7) ? theme.inactiveIcons : theme.primaryText} /></View>
              </Pressable>
            </View>
            <Animated.View style={[styles.grid, { opacity: monthOpacity }]}>
              {WEEKDAYS.map((day, index) => <Text key={index} style={[styles.weekday, label]}>{day}</Text>)}
              {dates.map((date, index) => {
                if (!date) return <View key={`empty-${index}`} style={styles.dayCell} />;
                const done = !!ledger[date];
                const isSelected = selected === date;
                const isFuture = date > today;
                const playable = isAvailableDailyDate(date, today);
                const dayLabel = parseCalendarDate(date)?.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                return (
                  <View key={date} style={styles.dayCell}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${dayLabel}. ${date === today ? 'Today. ' : ''}${done ? 'Completed' : isFuture ? 'Upcoming, not playable' : playable ? 'Not completed' : 'Unavailable'}.`}
                      accessibilityState={{ selected: isSelected, disabled: isFuture }}
                      onPress={() => selectDate(date)}
                      style={styles.dayPressable}
                    >
                      <Animated.View style={[styles.day, {
                        backgroundColor: isSelected ? selectionAnimation.interpolate({ inputRange: [0, 0.875, 1], outputRange: [done ? theme.victorySurface : isFuture ? theme.elevatedSurface : theme.tileBackground, theme.selectedTile, theme.selectedTile] }) : done ? theme.victorySurface : isFuture ? theme.elevatedSurface : theme.tileBackground,
                        borderColor: date === today ? theme.primaryAccent : 'transparent',
                        transform: [{ scale: isSelected ? selectionAnimation.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) : 1 }],
                      }]}>
                        <Text style={[styles.dayNumber, { color: isSelected ? theme.selectedTileText : done ? theme.secondaryMint : isFuture || !playable ? theme.inactiveIcons : theme.primaryText }]}>{Number(date.slice(8))}</Text>
                        {done ? <Text accessible={false} style={[styles.dot, { color: isSelected ? theme.selectedTileText : theme.primaryAccent }]}>•</Text> : null}
                      </Animated.View>
                    </Pressable>
                  </View>
                );
              })}
            </Animated.View>
            <View style={styles.legend}>
              <Text style={[styles.small, label]}><Text style={{ color: theme.secondaryMint }}>●</Text> Completed</Text>
              <Text style={[styles.small, label]}><Text style={{ color: theme.secondaryText }}>●</Text> Missed</Text>
              <Text style={[styles.small, label]}><Text style={{ color: theme.inactiveIcons }}>○</Text> Upcoming</Text>
            </View>
          </View>
          <View style={[styles.card, card]}>
            <Text style={[styles.eyebrow, { color: theme.primaryAccent }]}>{status}</Text>
            <Text style={[styles.dateTitle, title]}>{fullDate}</Text>
            <Text style={[styles.subtitle, label]}>Medium · {DIFFICULTIES.medium.gridSize} × {DIFFICULTIES.medium.gridSize} grid · {DIFFICULTIES.medium.objectiveCount} targets</Text>
            {available ? (
              <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                <Pressable onPress={play} onPressIn={() => animateButton(true)} onPressOut={() => animateButton(false)} disabled={!historyLoaded || savedDate !== selected} accessibilityRole="button" style={[styles.play, { backgroundColor: theme.primaryAccent, opacity: historyLoaded && savedDate === selected ? 1 : 0.5 }]}>
                  <Text style={[styles.playText, { color: theme.primaryButtonText }]}>{completed ? 'Replay puzzle' : selected === today ? unfinished ? "Continue today's puzzle" : "Play today's puzzle" : unfinished ? 'Continue puzzle' : 'Play missed puzzle'}</Text>
                </Pressable>
              </Animated.View>
            ) : <Text style={[styles.small, label]}>{future ? `Available on ${fullDate}.` : 'Not available before the release date.'}</Text>}
          </View>
          <View style={[styles.card, card]}>
            <Text style={[styles.dateTitle, title]}>{monthLabel.split(' ')[0]} progress</Text>
            <Text style={[styles.subtitle, label]}>{progress.completed} of {progress.available} puzzles completed</Text>
            <View style={[styles.track, { backgroundColor: theme.elevatedSurface }]}><Animated.View style={[styles.fill, { backgroundColor: theme.primaryAccent, width: progressAnimation.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} /></View>
            <Text style={[styles.small, label]}>{progress.elapsedCompleted} eligible elapsed days completed</Text>
          </View>
          {achievements.length ? <View style={[styles.card, card]}><Text style={[styles.eyebrow, { color: theme.purpleAccent }]}>LATEST ACHIEVEMENT</Text><Text style={[styles.dateTitle, title]}>{ACHIEVEMENTS[achievements[achievements.length - 1].id] ?? achievements[achievements.length - 1].id}</Text></View> : null}
        </Animated.View>
      </ScrollView>
      <Modal visible={info} transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={() => setInfo(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modal, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, title]}>How daily challenges work</Text>
            <Text style={[styles.modalBody, label]}>A new Medium puzzle becomes available each local day. Complete it today to build your streak. Missing a day breaks your active streak. Previous eligible puzzles remain playable, but older completions do not restore a streak. Replays can improve your performance. Practice does not affect daily streaks.</Text>
            <Pressable onPress={() => setInfo(false)} accessibilityRole="button" style={[styles.play, { backgroundColor: theme.primaryAccent }]}><Text style={[styles.playText, { color: theme.primaryButtonText }]}>Got it</Text></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 }, content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, headingText: { flex: 1 },
  heading: { fontFamily: 'Inter_700Bold', fontSize: 28, lineHeight: 34, letterSpacing: -0.8 }, subtitle: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 3 },
  iconButton: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: 1, borderRadius: 22, padding: 16, marginTop: 16 }, streak: { minHeight: 116 }, streakRow: { flexDirection: 'row', alignItems: 'center' },
  flame: { width: 62, height: 62, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }, streakText: { flex: 1, marginLeft: 16 },
  eyebrow: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1 }, streakValue: { fontFamily: 'Inter_700Bold', fontSize: 30, lineHeight: 36 },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 12 }, small: { fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 6 },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrowIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  month: { fontFamily: 'Inter_700Bold', fontSize: 17 }, grid: { flexDirection: 'row', flexWrap: 'wrap' }, weekday: { width: '14.2857%', textAlign: 'center', fontFamily: 'Inter_600SemiBold', fontSize: 11, paddingVertical: 8 },
  dayCell: { width: '14.2857%', aspectRatio: 1, padding: 2 }, dayPressable: { flex: 1 }, day: { flex: 1, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dayNumber: { fontFamily: 'Inter_500Medium', fontSize: 13 }, dot: { position: 'absolute', bottom: 0, fontSize: 10 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', marginTop: 8 },
  dateTitle: { fontFamily: 'Inter_700Bold', fontSize: 18, marginTop: 5 }, play: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 12, paddingHorizontal: 12 },
  playText: { fontFamily: 'Inter_700Bold', fontSize: 14, textAlign: 'center' }, track: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 12 }, fill: { height: 8, borderRadius: 4 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.65)', padding: 24 }, modal: { width: '100%', maxWidth: 470, borderRadius: 24, borderWidth: 1, padding: 24 },
  modalTitle: { fontFamily: 'Inter_700Bold', fontSize: 22 }, modalBody: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, marginTop: 12 },
});
