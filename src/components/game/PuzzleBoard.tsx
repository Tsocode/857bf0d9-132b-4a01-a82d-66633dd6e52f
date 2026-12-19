import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { useTheme } from '@/src/theme/ThemeProvider';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';
import type { Tile } from '@/src/game/types';
import { BOARD_INSET, TILE_GAP, getTileSize } from './boardLayout';
import { GestureSurface } from './GestureSurface';

type Props = {
  board: Tile[];
  gridSize: number;
  selected: number[];
  hintPath: number[];
  isLocked: boolean;
  errorPulse: boolean;
  onSelect: (index: number) => void;
  onSubmit: () => void;
  onDragStart: () => void;
  onDragCancel: () => void;
  pulseSelected?: boolean;
  success?: boolean;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const BLAST_TILES = ['#9D174D', '#1D4ED8', '#6D28D9', '#047857', '#9A3412'];

export function PuzzleBoard({ board, gridSize, selected, hintPath, isLocked, errorPulse, onSelect, onSubmit, onDragStart, onDragCancel, pulseSelected = false, success = false }: Props) {
  const { theme, preferences, isDark } = useTheme();
  const reducedMotion = useEffectiveReducedMotion();
  const blast = preferences.visualStyle === 'blast';
  const [boardWidth, setBoardWidth] = useState(0);
  const [shake] = useState(() => new Animated.Value(0));
  const [tilePulse] = useState(() => new Animated.Value(1));
  const [selectionScale] = useState(() => new Animated.Value(1));
  const [successScale] = useState(() => new Animated.Value(1));
  const [refillOffset] = useState(() => new Animated.Value(0));
  const [burstOpacity] = useState(() => new Animated.Value(0));
  const selectedKey = selected.join(',');
  const boardKey = board.map((tile) => tile.id).join(',');

  const padding = BOARD_INSET;
  const gap = TILE_GAP;
  const tileSize = getTileSize(boardWidth, gridSize);
  const center = (index: number) => ({
    x: padding + (index % gridSize) * (tileSize + gap) + tileSize / 2,
    y: padding + Math.floor(index / gridSize) * (tileSize + gap) + tileSize / 2,
  });
  const points = (path: number[]) => path.map((index) => {
    const point = center(index);
    return `${point.x},${point.y + tileSize * 0.25}`;
  }).join(' ');

  useEffect(() => {
    if (!errorPulse || reducedMotion) return;
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: -4, duration: 35, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 4, duration: 35, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -3, duration: 40, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 3, duration: 40, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 70, useNativeDriver: true }),
    ]).start();
  }, [errorPulse, reducedMotion, shake]);

  useEffect(() => {
    if (reducedMotion || selected.length === 0) {
      selectionScale.setValue(1);
      return;
    }
    selectionScale.setValue(1.06);
    Animated.timing(selectionScale, { toValue: 1, duration: 90, useNativeDriver: true }).start();
  }, [reducedMotion, selected.length, selectedKey, selectionScale]);

  useEffect(() => {
    if (!success || reducedMotion) {
      successScale.setValue(1);
      burstOpacity.setValue(0);
      return;
    }
    successScale.setValue(1);
    burstOpacity.setValue(1);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(successScale, { toValue: 1.12, duration: 90, useNativeDriver: true }),
        Animated.timing(successScale, { toValue: 0.8, duration: 130, useNativeDriver: true }),
      ]),
      Animated.timing(burstOpacity, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [burstOpacity, reducedMotion, success, successScale]);

  useEffect(() => {
    if (reducedMotion) return;
    refillOffset.setValue(-6);
    Animated.timing(refillOffset, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  }, [boardKey, reducedMotion, refillOffset]);

  useEffect(() => {
    if (!pulseSelected || selected.length === 0) {
      tilePulse.setValue(1);
      return;
    }
    tilePulse.setValue(1);
    Animated.sequence([
      Animated.timing(tilePulse, { toValue: 0.78, duration: 300, useNativeDriver: true }),
      Animated.timing(tilePulse, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [pulseSelected, selected.length, selectedKey, tilePulse]);

  return (
    <GestureSurface width={boardWidth} gridSize={gridSize} disabled={isLocked} onTap={onSelect} onDragStart={onDragStart} onDragTile={onSelect} onDragEnd={onSubmit} onDragCancel={onDragCancel}>
    <Animated.View
      onLayout={(event) => setBoardWidth(event.nativeEvent.layout.width)}
      style={[
        styles.board,
        {
          backgroundColor: theme.surface,
          borderColor: errorPulse ? theme.error : theme.border,
          transform: [{ translateX: shake }, { translateY: refillOffset }],
        },
      ]}
    >
      <View style={styles.grid} pointerEvents="box-none">
        {board.map((tile, index) => {
          const isSelected = selected.includes(index);
          const hintStep = hintPath.indexOf(index) + 1;
          const isHint = hintStep > 0;
          return (
            <AnimatedPressable
              key={tile.id}
              accessibilityRole="button"
              accessibilityLabel={`Tile ${tile.value}${isHint ? `, hint step ${hintStep}` : ''}`}
              accessibilityState={{ selected: isSelected }}
              disabled={isLocked}
              onPress={() => onSelect(index)}
              style={[
                styles.tile,
                {
                  width: tileSize,
                  height: tileSize,
                  marginRight: (index + 1) % gridSize === 0 ? 0 : gap,
                  marginBottom: index >= board.length - gridSize ? 0 : gap,
                  borderColor: isHint ? '#FBBF24' : isSelected ? (blast ? '#FBBF24' : theme.primaryAccent) : theme.tileBorder,
                  borderWidth: isSelected || isHint ? 3 : 1,
                  backgroundColor: blast ? BLAST_TILES[(tile.value + index) % BLAST_TILES.length] : isSelected ? theme.selectedTile : theme.tileBackground,
                  opacity: isSelected && success && !reducedMotion ? burstOpacity : isSelected && pulseSelected ? tilePulse : 1,
                  transform: [{ scale: isSelected ? (success ? successScale : selectionScale) : 1 }],
                },
              ]}
            >
              {blast ? <View pointerEvents="none" style={styles.highlight} /> : null}
              {isHint ? <View pointerEvents="none" style={styles.hintBadge}><Text style={styles.hintBadgeText}>{hintStep}</Text></View> : null}
              <Text
                allowFontScaling
                style={[
                  styles.number,
                  {
                    color: blast ? '#FFFFFF' : isSelected ? theme.selectedTileText : theme.primaryText,
                    fontSize: gridSize >= 6 ? 22 : gridSize === 4 ? 28 : 26,
                  },
                ]}
              >
                {tile.value}
              </Text>
            </AnimatedPressable>
          );
        })}
      </View>
      {boardWidth > 0 && (hintPath.length > 1 || selected.length > 1) ? (
        <Svg pointerEvents="none" width={boardWidth} height={boardWidth} style={StyleSheet.absoluteFill}>
          {hintPath.length > 1 ? <Polyline points={points(hintPath)} fill="none" stroke="#FBBF24" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /> : null}
          {selected.length > 1 ? <Polyline points={points(selected)} fill="none" stroke={isDark ? '#FFFFFF' : '#312E81'} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /> : null}
        </Svg>
      ) : null}
      {success && !reducedMotion ? (
        <Animated.View pointerEvents="none" style={[styles.burst, { opacity: burstOpacity }]}>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <View key={index} style={[styles.spark, { transform: [{ rotate: `${index * 60}deg` }, { translateY: -35 }] }]} />
          ))}
        </Animated.View>
      ) : null}
    </Animated.View>
    </GestureSurface>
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
    overflow: 'hidden',
  },
  highlight: { position: 'absolute', top: 2, left: 5, right: 5, height: 4, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.28)' },
  hintBadge: { position: 'absolute', top: 2, left: 2, minWidth: 18, height: 18, paddingHorizontal: 3, borderRadius: 9, borderWidth: 1, borderColor: '#111827', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  hintBadgeText: { color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 11, lineHeight: 14 },
  burst: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  spark: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#FBBF24' },
  number: {
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
});
