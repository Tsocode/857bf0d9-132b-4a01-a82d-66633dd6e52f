import { View } from 'react-native';


export function DifficultyGrid({ gridSize, accent, background }: { gridSize: number; accent: string; background: string }) {
  const size = gridSize === 4 ? 46 : gridSize === 5 ? 46 : 46;
  const gap = gridSize === 6 ? 1.25 : 2;
  const tile = (size - gap * (gridSize - 1)) / gridSize;
  const fullMask = [
    true, true, false, true, true, false,
  ];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{
        width: 64,
        height: 64,
        borderRadius: 14,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ width: size, height: size, flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: gridSize * gridSize }, (_, index) => (
          <View
            key={index}
            style={{
              width: tile,
              height: tile,
              marginRight: (index + 1) % gridSize === 0 ? 0 : gap,
              marginBottom: gap,
              borderRadius: 2,
              backgroundColor: accent,
              opacity: fullMask[index % fullMask.length] ? 1 : 0.35,
            }}
          />
        ))}
      </View>
    </View>
  );
}
