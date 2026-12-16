import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import type { Difficulty } from '@/src/game/types';
import type { DifficultyConfig } from '@/src/game/config';
import { useTheme } from '@/src/theme/ThemeProvider';
import { DifficultyGrid } from './DifficultyGrid';

type Props = {
  difficulty: Difficulty;
  title: string;
  description: string;
  config: DifficultyConfig;
  accent: string;
  illustration: string;
  selected: boolean;
  onPress: () => void;
};

export function DifficultyCard(props: Props) {
  const { theme } = useTheme();
  const [scale] = useState(() => new Animated.Value(1));
  const [indicatorScale] = useState(() => new Animated.Value(props.selected ? 1 : 0.85));

  useEffect(() => {
    Animated.timing(indicatorScale, {
      toValue: props.selected ? 1 : 0.85,
      duration: props.selected ? 180 : 160,
      useNativeDriver: true,
    }).start();
  }, [indicatorScale, props.selected]);

  const onPressIn = () => {
    Animated.timing(scale, { toValue: 0.985, duration: 90, useNativeDriver: true }).start();
  };
  const onPressOut = () => {
    Animated.timing(scale, { toValue: 1, duration: 150, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={`${props.title}. ${props.description}. ${props.config.gridSize} by ${props.config.gridSize} grid, ${props.config.moves} moves, ${props.config.objectiveCount} targets`}
        accessibilityState={{ selected: props.selected }}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={props.onPress}
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: props.selected ? theme.primaryAccent : theme.border,
            borderWidth: 2,
          },
        ]}
      >
        <View style={styles.topRow}>
          <DifficultyGrid gridSize={props.config.gridSize} accent={props.accent} background={props.illustration} />
          <View style={styles.textBlock}>
            <Text style={[styles.title, { color: theme.primaryText }]}>{props.title}</Text>
            <Text style={[styles.description, { color: theme.secondaryText }]}>{props.description}</Text>
          </View>
          <Animated.View
            style={[
              styles.indicator,
              {
                borderColor: props.selected ? theme.primaryAccent : theme.inactiveIcons,
                backgroundColor: props.selected ? theme.primaryAccent : 'transparent',
                transform: [{ scale: indicatorScale }],
              },
            ]}
          >
            {props.selected ? <Ionicons name="checkmark" size={12} color={theme.primaryButtonText} /> : null}
          </Animated.View>
        </View>
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <View style={styles.metadata}>
          <Text style={[styles.metadataText, { color: theme.secondaryText }]}>{props.config.gridSize} × {props.config.gridSize} grid</Text>
          <Text style={[styles.metadataText, { color: theme.secondaryText }]}>{props.config.moves} moves</Text>
          <Text style={[styles.metadataText, { color: theme.secondaryText }]}>{props.config.objectiveCount} targets</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { height: 124, borderRadius: 20, padding: 16 },
  topRow: { height: 64, flexDirection: 'row', alignItems: 'center' },
  textBlock: { flex: 1, marginLeft: 14 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 21, lineHeight: 26 },
  description: { marginTop: 2, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17 },
  indicator: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  divider: { height: 1, marginTop: 12 },
  metadata: { height: 18, marginTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metadataText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
});
