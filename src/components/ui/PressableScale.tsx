import type { PropsWithChildren } from 'react';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import { Pressable } from 'react-native';
import Animated, { useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';
import { hapticFeedback } from '@/src/services/haptics';

type Props = PropsWithChildren<
  PressableProps & {
    scaleTo?: number;
    style?: StyleProp<ViewStyle>;
    haptic?: boolean;
  }
>;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PressableScale({
  children,
  scaleTo = 0.97,
  style,
  haptic = false,
  onPress,
  ...props
}: Props) {
  const scale = useSharedValue(1);
  const reduceMotion = useEffectiveReducedMotion();

  const animateTo = (value: number) => {
    if (reduceMotion) {
      scale.value = value;
      return;
    }
    if (value === 1) {
      scale.value = withSpring(value, { damping: 18, stiffness: 280, mass: 0.6 });
    } else {
      scale.value = withTiming(value, { duration: 90 });
    }
  };

  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => {
        animateTo(scaleTo);
        props.onPressIn?.(event);
      }}
      onPressOut={(event) => {
        animateTo(1);
        props.onPressOut?.(event);
      }}
      onPress={(event) => {
        if (haptic) void hapticFeedback('light');
        onPress?.(event);
      }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}
