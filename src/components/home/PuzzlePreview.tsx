import { StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { useTheme } from '@/src/theme/ThemeProvider';

const values = [
  [2, 4, 7, 1],
  [8, 3, 5, 6],
  [1, 9, 2, 4],
] as const;

export function PuzzlePreview() {
  const { theme } = useTheme();
  const tileWidth = 36;
  const tileHeight = 29;
  const gapX = 6;
  const gapY = 5;
  const width = tileWidth * 4 + gapX * 3;
  const height = tileHeight * 3 + gapY * 2;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.preview, { width, height }]}
    >
      <Svg
        width={width}
        height={height}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Polyline
          points="60,14.5 60,48.5 102,48.5"
          fill="none"
          stroke={theme.paleMint}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      {values.map((row, rowIndex) =>
        row.map((value, columnIndex) => {
          const selected =
            (rowIndex === 0 && columnIndex === 1) ||
            (rowIndex === 1 && columnIndex === 1) ||
            (rowIndex === 1 && columnIndex === 2);
          return (
            <View
              key={`${rowIndex}-${columnIndex}`}
              style={[
                styles.tile,
                {
                  left: columnIndex * (tileWidth + gapX),
                  top: rowIndex * (tileHeight + gapY),
                  width: tileWidth,
                  height: tileHeight,
                  backgroundColor: selected ? theme.primaryAccent : theme.previewTiles,
                },
              ]}
            >
              <Text
                style={[
                  styles.number,
                  {
                    color: selected ? theme.primaryButtonText : theme.previewTileText,
                    fontFamily: 'Inter_700Bold',
                  },
                ]}
              >
                {value}
              </Text>
            </View>
          );
        }),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { position: 'relative' },
  tile: {
    position: 'absolute',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    fontSize: 15,
    lineHeight: 18,
  },
});
