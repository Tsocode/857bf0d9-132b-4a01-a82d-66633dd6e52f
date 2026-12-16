import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { Statistics } from '@/src/types/statistics';
import { useTheme } from '@/src/theme/ThemeProvider';

type Props = { statistics: Statistics };

export function ProgressCards({ statistics }: Props) {
  const { theme } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();

  const cards = [
    { value: statistics.dayStreak, label: 'Day streak', color: theme.streakAccent },
    { value: statistics.puzzlesSolved, label: 'Puzzles solved', color: theme.primaryAccent },
    { value: statistics.bestScore, label: 'Best score', color: theme.purpleAccent },
  ];

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={[styles.sectionTitle, { color: theme.primaryText }]}>Your progress</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View statistics"
          onPress={() => router.push('/stats')}
          hitSlop={8}
          style={({ pressed }) => [styles.viewStats, pressed && { opacity: 0.72 }]}
        >
          <Text style={[styles.viewStatsText, { color: theme.primaryAccent }]}>View stats</Text>
        </Pressable>
      </View>
      <View style={[styles.cards, width < 340 && styles.cardsReflow]}>
        {cards.map((card) => (
          <View
            key={card.label}
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
              width < 340 && styles.cardReflow,
            ]}
          >
            <View style={[styles.indicator, { backgroundColor: card.color }]} />
            <Text
              allowFontScaling
              style={[styles.value, { color: theme.primaryText }]}
            >
              {card.value}
            </Text>
            <Text
              allowFontScaling
              style={[styles.label, { color: theme.secondaryText }]}
            >
              {card.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 16 },
  header: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    lineHeight: 22,
  },
  viewStats: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  viewStatsText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  cards: {
    flexDirection: 'row',
    gap: 9,
  },
  cardsReflow: {
    flexWrap: 'wrap',
  },
  card: {
    flex: 1,
    height: 82,
    minWidth: 94,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  cardReflow: {
    flexGrow: 1,
    flexBasis: '31%',
  },
  indicator: {
    position: 'absolute',
    right: 12,
    top: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  value: {
    fontFamily: 'Inter_700Bold',
    fontSize: 25,
    lineHeight: 30,
  },
  label: {
    marginTop: 4,
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    lineHeight: 14,
  },
});
