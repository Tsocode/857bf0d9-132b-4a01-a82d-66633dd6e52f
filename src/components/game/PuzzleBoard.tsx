import { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { useTheme } from '@/src/theme/ThemeProvider';
import type { Tile } from '@/src/game/types';

type Props = {
  board: Tile[];
  gridSize: number;
  selected: number[];
  hintPath: number[];
  isLocked: boolean;
  errorPulse: boolean;
  onSelect: (index: number) => void;
  onSubmit: () => void;
};

export function PuzzleBoard({ board, gridSize, selected, hintPath, isLocked, errorPulse, onSelect, onSubmit }: Props) {
  const { theme } = useTheme();
  const [boardWidth, setBoardWidth] = useState(0);
  const [shake] = useState(() => new Animated.Value(0));

  const selectAt = useCallback((x: number, y: number) => {
    if (!boardWidth) return;
    const padding = 10;
    const gap = 6;
    const inner = boardWidth - padding * 2;
    const tileSize = (inner - gap * (gridSize - 1)) / gridSize;
    const col = Math.floor((x - padding) / (tileSize + gap));
    const row = Math.floor((y - padding) / (tileSize + gap));
    if (col < 0 || col >= gridSize || row < 0 || row >= gridSize) return;
    const withinCol = (x - padding) - col * (tileSize + gap);
    const withinRow = (y - padding) - row * (tileSize + gap);
    if (withinCol <= tileSize && withinRow <= tileSize) onSelect(row * gridSize + col);
  }, [boardWidth, gridSize, onSelect]);

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !isLocked,
    onMoveShouldSetPanResponder: () => !isLocked,
    onPanResponderGrant: (event) => selectAt(event.nativeEvent.locationX, event.nativeEvent.locationY),
    onPanResponderMove: (event) => selectAt(event.nativeEvent.locationX, event.nativeEvent.locationY),
    onPanResponderRelease: () => onSubmit(),
  }), [isLocked, onSubmit, selectAt]);

  const padding = 10;
  const gap = 6;
  const inner = Math.max(0, boardWidth - padding * 2);
  const tileSize = gridSize ? (inner - gap * (gridSize - 1)) / gridSize : 0;
  const center = (index: number) => ({
    x: padding + (index % gridSize) * (tileSize + gap) + tileSize / 2,
    y: padding + Math.floor(index / gridSize) * (tileSize + gap) + tileSize / 2,
  });
  const points = selected.map((index) => {
    const point = center(index);
    return `${point.x},${point.y}`;
  }).join(' ');

  useEffect(() => {
    if (!errorPulse) return;
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: -4, duration: 35, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 4, duration: 35, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -3, duration: 40, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 3, duration: 40, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 70, useNativeDriver: true }),
    ]).start();
  }, [errorPulse, shake]);

  return (
    <Animated.View
      onLayout={(event) => setBoardWidth(event.nativeEvent.layout.width)}
      {...panResponder.panHandlers}
      style={[
        styles.board,
        {
          backgroundColor: theme.surface,
          borderColor: errorPulse ? theme.error : theme.border,
          transform: [{ translateX: shake }],
        },
      ]}
    >
      {boardWidth > 0 && selected.length > 1 ? (
        <Svg width={boardWidth} height={boardWidth} style={StyleSheet.absoluteFill}>
          <Polyline points={points} fill="none" stroke={theme.paleMint} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : null}
      <View style={styles.grid} pointerEvents="box-none">
        {board.map((tile, index) => {
          const isSelected = selected.includes(index);
          const isHint = hintPath.includes(index);
          return (
            <Pressable
              key={tile.id}
              accessibilityRole="button"
              accessibilityLabel={`Tile ${tile.value}`}
              accessibilityState={{ selected: isSelected }}
              disabled={isLocked}
              onPress={() => onSelect(index)}
              style={[
                styles.tile,
                {
                  width: tileSize,
                  height: tileSize,
                  marginRight: (index + 1) % gridSize === 0 ? 0 : gap,
                  marginBottom: gap,
                  borderColor: isHint ? theme.purpleAccent : isSelected ? theme.primaryAccent : theme.tileBorder,
                  backgroundColor: isSelected ? theme.selectedTile : theme.tileBackground,
                },
              ]}
            >
              <Text
                allowFontScaling
                style={[
                  styles.number,
                  {
                    color: isSelected ? theme.selectedTileText : theme.primaryText,
                    fontSize: gridSize >= 6 ? 22 : gridSize === 4 ? 28 : 26,
                  },
                ]}
              >
                {tile.value}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  board: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 24,
    borderWidth: 1,
    padding: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tile: {
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
});
