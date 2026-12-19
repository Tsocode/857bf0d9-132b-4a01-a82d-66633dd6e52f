import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';

export function Confetti() {
  const { theme } = useTheme();
  const reducedMotion = useEffectiveReducedMotion();
  const [particles] = useState(() => Array.from({ length: 20 }, (_, index) => ({
    progress: new Animated.Value(0),
    x: ((index * 47) % 220) - 110,
    y: 35 + ((index * 31) % 90),
  })));

  useEffect(() => {
    if (reducedMotion) return;
    Animated.parallel(particles.map((particle, index) =>
      Animated.timing(particle.progress, {
        toValue: 1,
        duration: 1200,
        delay: index % 4 * 20,
        useNativeDriver: true,
      }),
    )).start();
  }, [particles, reducedMotion]);

  if (reducedMotion) return null;
  return (
    <View pointerEvents="none" style={styles.container}>
      {particles.map((particle, index) => {
        const color = [theme.primaryAccent, theme.purpleAccent, theme.rewardAccent][index % 3];
        return (
          <Animated.View
            key={index}
            style={[
              styles.particle,
              {
                backgroundColor: color,
                opacity: particle.progress.interpolate({ inputRange: [0, 0.75, 1], outputRange: [0.9, 1, 0] }),
                transform: [
                  { translateX: particle.progress.interpolate({ inputRange: [0, 1], outputRange: [0, particle.x] }) },
                  { translateY: particle.progress.interpolate({ inputRange: [0, 1], outputRange: [0, particle.y] }) },
                  { rotate: particle.progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${180 + index * 15}deg`] }) },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 170, left: '50%', width: 1, height: 1, zIndex: 10 },
  particle: { position: 'absolute', width: 7, height: 7, borderRadius: 2 },
});
