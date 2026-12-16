import { Ionicons } from '@expo/vector-icons';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, Text } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function PrimaryButton({ label, onPress, style, accessibilityLabel }: Props) {
  const { theme } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      haptic
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: theme.primaryAccent },
        style,
      ]}
    >
      <Ionicons name="play" size={16} color={theme.primaryButtonText} />
      <Text
        style={[
          styles.label,
          { color: theme.primaryButtonText, fontFamily: 'Inter_700Bold' },
        ]}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  label: {
    fontSize: 16,
    lineHeight: 20,
  },
});
