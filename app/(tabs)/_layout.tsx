import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/src/theme/ThemeProvider';

export default function TabLayout() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
      tabBar={(props) => (
        <View
          style={[
            styles.tabBar,
            {
              height: 65 + insets.bottom,
              paddingBottom: insets.bottom,
              backgroundColor: theme.bottomNavigation,
              borderTopColor: theme.border,
            },
          ]}
        >
          {props.state.routes.map((route, index) => {
            const active = props.state.index === index;
            const config =
              route.name === 'index'
                ? { label: 'Home', icon: 'home-outline' as const }
                : route.name === 'daily'
                  ? { label: 'Daily', icon: 'calendar-outline' as const }
                  : { label: 'Stats', icon: 'stats-chart-outline' as const };
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={config.label}
                accessibilityState={{ selected: active }}
                hitSlop={8}
                onPress={() =>
                  router.navigate(
                    route.name === 'index'
                      ? '/'
                      : route.name === 'daily'
                        ? '/daily'
                        : '/stats',
                  )
                }
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}
              >
                <Ionicons
                  name={config.icon}
                  size={24}
                  color={active ? theme.primaryAccent : theme.inactiveIcons}
                />
                <Text
                  style={[
                    styles.label,
                    { color: active ? theme.primaryAccent : theme.secondaryText },
                  ]}
                >
                  {config.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="daily" />
      <Tabs.Screen name="stats" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  item: {
    flex: 1,
    height: 65,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  pressed: { opacity: 0.72 },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
});
