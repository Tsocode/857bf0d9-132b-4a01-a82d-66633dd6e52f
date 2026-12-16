# Phase 01 - Home Screen Implementation Handover

## Scope status

Phase 1 implementation is complete. This report excludes gameplay, advertising, purchases, authentication, analytics, remote backend, and any complete puzzle engine work.

## Environment

- Workspace: project root.
- Platform: Windows
- Expo SDK: 58
- React: 19.3.0
- React Native: 0.88.2
- Expo Router: 58.1.0
- TypeScript: 6.0.3
- Initial workspace: empty
- Git repository: not initialized

## Complete relevant project directory structure

```text
.
|-- app/
|   |-- _layout.tsx
|   |-- settings.tsx
|   |-- practice.tsx
|   `-- (tabs)/
|       |-- _layout.tsx
|       |-- index.tsx
|       |-- daily.tsx
|       `-- stats.tsx
|-- assets/
|-- components/
|   `-- Themed.tsx
|-- constants/
|-- docs/
|   |-- design/
|   |   `-- home-screen.md
|   `-- handover/
|       `-- phase-01-home-screen.md
|-- src/
|   |-- components/
|   |   |-- home/
|   |   |   |-- AppHeader.tsx
|   |   |   |-- DailyChallengeCard.tsx
|   |   |   |-- PracticeCard.tsx
|   |   |   |-- ProgressCards.tsx
|   |   |   `-- PuzzlePreview.tsx
|   |   `-- ui/
|   |       |-- PressableScale.tsx
|   |       `-- PrimaryButton.tsx
|   |-- storage/
|   |   `-- statistics.ts
|   |-- theme/
|   |   |-- colors.ts
|   |   |-- config.ts
|   |   |-- index.ts
|   |   |-- spacing.ts
|   |   |-- ThemeProvider.tsx
|   |   `-- typography.ts
|   `-- types/
|       `-- statistics.ts
|-- app.json
|-- package.json
|-- package-lock.json
`-- tsconfig.json
```

## Installed dependencies

Runtime dependencies and exact resolved versions:

- `@expo-google-fonts/inter@0.4.3`
- `@expo/vector-icons@15.1.1`
- `@react-native-async-storage/async-storage@2.2.0`
- `expo@58.1.3`
- `expo-constants@58.0.16`
- `expo-font@58.0.12`
- `expo-haptics@58.0.8`
- `expo-linear-gradient@58.0.4`
- `expo-linking@58.0.17`
- `expo-router@58.1.0`
- `expo-splash-screen@58.0.15`
- `expo-status-bar@58.0.6`
- `expo-symbols@58.0.5`
- `expo-web-browser@58.1.0`
- `react@19.3.0`
- `react-dom@19.3.0`
- `react-native@0.88.2`
- `react-native-reanimated@4.7.1`
- `react-native-safe-area-context@5.11.1`
- `react-native-screens@4.31.0`
- `react-native-svg@15.16.0`
- `react-native-web@0.21.4`
- `react-native-worklets@0.13.0`

Development dependencies:

- `@types/react@19.3.4`
- `typescript@6.0.3`

These dependencies implement licensed Inter fonts, Expo-compatible icons, local storage, haptics, gradients, SVG illustration primitives, safe areas, navigation, and animations.

## Design values

### Shared spacing

`4, 8, 12, 16, 20, 24, 32, 40, 48` dp.

Reference viewport: `390 x 844` dp. Horizontal padding: `24` dp. Reference content width: `342` dp. Tablet content maximum: `520` dp.

### Dark theme

- Background: `#0B1120`
- Surface: `#151F31`
- Elevated surface: `#182235`
- Primary accent: `#34D399`
- Secondary mint: `#6EE7B7`
- Pale mint: `#A7F3D0`
- Primary button text: `#052E23`
- Primary text: `#F8FAFC`
- Secondary text: `#94A3B8`
- Inactive icons: `#64748B`
- Borders: `#29364B`
- Preview tiles: `#243247`
- Preview tile text: `#CBD5E1`
- Purple accent: `#A78BFA`
- Light purple: `#C4B5FD`
- Purple icon background: `#292443`
- Streak accent: `#FBBF24`
- Error: `#FB7185`
- Daily label background: `#153C36`
- Bottom navigation: `#101827`

### Light theme

- Background: `#F4F7F8`
- Surface: `#FFFFFF`
- Elevated surface: `#EEF3F5`
- Primary accent: `#047857`
- Primary button text: `#FFFFFF`
- Primary text: `#0F172A`
- Secondary text: `#475569`
- Inactive icons: `#64748B`
- Borders: `#DCE4EA`
- Preview tiles: `#E2E8F0`
- Preview tile text: `#1E293B`
- Purple accent: `#6D28D9`
- Streak accent: `#B45309`
- Error: `#BE123C`
- Bottom navigation: `#FFFFFF`

### Typography

Inter weights used: 400 Regular, 500 Medium, 600 Semibold, 700 Bold.

- Brand: 27 sp / 700 / -1.1 letter spacing
- Hero: 30 sp / 700 / 34 line height / -1 letter spacing
- Feature card: 25 sp / 700 / 30 line height
- Section: 17 sp / 700 / 22 line height
- Button: 16 sp / 700 / 20 line height
- Card title: 16 sp / 700 / 20 line height
- Body: 14 sp / 400 / 20 line height
- Supporting: 13 sp / 400 / 18 line height
- Small: 12 sp / 400 / 16 line height
- Statistics value: 25 sp / 700 / tabular rendering
- Statistics label: 11 sp / 500 / 14 line height
- Navigation: 11 sp / 600
- Overline: 11 sp / 700 / 0.9 letter spacing

### Layout values

- Header height: 44 dp
- Logo: 42 x 42 dp, radius 13 dp
- Logo symbol: 24 dp, stroke 2.5 dp
- Settings button: 44 x 44 dp, radius 14 dp
- Header hero gap: approximately 14 dp
- Daily card: 286 dp height, 24 dp radius, 1 dp border, 16 dp internal padding
- Daily label: 25 dp height, 13 dp radius
- Puzzle tiles: 36 dp wide, 29 dp high, 6 dp horizontal gap, 5 dp vertical gap, 8 dp radius
- Puzzle numbers: 15 sp bold
- Puzzle path: 5 dp, pale mint
- Primary button: 50 dp height, 15 dp radius
- Practice card: minimum 68 dp height, 17 dp radius
- Left practice icon: 42 x 42 dp, 12 dp radius
- Statistics cards: 82 dp height, 16 dp radius, 9 dp gap
- Bottom navigation: 65 dp + bottom safe-area inset

## Implemented interaction behavior

- Initial home entrance: 280 ms native opacity 0 to 1 and translate Y 8 to 0 dp. Reduced motion removes the entrance movement.
- Primary button: 90 ms scale to 0.97, spring return at approximately 150 ms settling behavior, and one light haptic on accepted press.
- Practice card: scales to 0.98 on press and restores on release.
- Bottom navigation: active/inactive icon and label colors switch without exaggerated movement.
- Puzzle illustration: static on initial presentation; no perpetual animation loop.
- Statistics: initialize asynchronously from local storage. Numeric animation is not implemented because no genuine values exist yet.
- Font scaling remains enabled. Minimum 44 dp touch targets are used for major actions.

## Navigation and placeholders

- `/` or `(tabs)/index`: home screen
- `/daily`: daily puzzle placeholder
- `/stats`: zero-state statistics placeholder
- `/practice`: practice placeholder
- `/settings`: appearance settings
- Home, Daily, and Stats use the Expo Router tabs layout.
- `/two` was removed from the custom tab layout.

## Local storage

Storage key `sumora.statistics` stores:

```json
{"dayStreak":0,"puzzlesSolved":0,"bestScore":0}
```

Missing storage initializes and persists zero values. Malformed or partial JSON falls back to the same zero object.

Theme storage key `sumora.theme` stores `dark` or `light`. Dark is the initial fallback.

## Deviations from the original specification

- The initial workspace had no application, so a new Expo Router SDK 58 project was initialized.
- No native iOS/Android screenshot was produced.
- The web screenshot attempts failed to render visible app output and their blank files were removed.
- No persistent numeric animation exists because no genuine post-zero statistics updates are implemented.
- The app does not yet contain a real gameplay route, by deliberate Phase 1 scope.
- The daily card dark diagonal gradient uses the available `expo-linear-gradient`.
- Light theme adds a light purple icon color and light purple icon background locally because those exact light secondary values were not specified.
- Three moderate npm audit findings were reported by the template dependency graph; no forced dependency upgrades were performed.

## Validation

### `npm.cmd run typecheck`

Passed. The final run completed with no TypeScript errors.

### `npm.cmd run check`

Passed: `Dependencies are up to date`.

### `npx.cmd expo export --platform web`

Passed and exported the project bundle to `dist`.

The export bundles the Expo Router entry and all created routes. It also completed a web bundle compilation.

### Web screenshot attempts

No valid screenshot was captured. The live Metro server initially returned a 500/unknown Metro module error after cache reuse. A cache-cleared restart did not produce visible DOM. The static export has no top-level `index.html` in `dist/client`, so a static HTTP server showed the export directory listing instead of the app. Blank diagnostic capture files were removed.

## Outstanding issues and limitations

- Phase 2 puzzle engine is not implemented.
- Daily and practice routes are honest placeholders.
- Stats route is a zero-state placeholder.
- No real device test or native iOS screenshot was performed.
- Responsive layouts were compile-checked but not visually verified on physical iPhones.
- No automated test suite was provided by the template.
- No lint script was present in the original template.
- No Git repository exists, so no Git diff or commit history was created.
- Numeric statistics update animation will require genuine statistic update events in a later phase.

## Physical iPhone launch instructions

1. Install Expo Go from the App Store if it is not already installed.
2. Keep the iPhone and development computer on the same Wi-Fi network.
3. From this workspace, run `npm start`.
4. On Windows, if Metro prints a LAN URL, open the QR code in the Expo Go app or use the iPhone Camera app.
5. If the LAN QR code fails, run `npx expo start --tunnel`.
6. Wait for Metro to bundle the app, then open the Sumora home screen.
7. Verify 390 dp rendering near 390 x 844 logical pixels.
8. Open Settings from the header to switch between Dark and Light.
9. Tap Daily to verify the placeholder route and Practice to verify the practice placeholder.
10. Use the bottom navigation to verify Home, Daily, and Stats.

## Screenshot paths

No valid dark-mode or light-mode app screenshots were produced. The attempted files were not retained because they were blank:

- `screenshots/phase-01-home-dark-390x844.png`
- `screenshots/phase-01-home-light-390x844.png`

## Source code

The following sections contain the actual source code for project files created or modified for Phase 1.

### "app\_layout.tsx"

```tsx
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { ThemeProvider, useTheme } from '@/src/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  );
}

function ThemedApp() {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
`\n
### "app\(tabs)\_layout.tsx"

```tsx
import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/src/theme/ThemeProvider';

export default function TabLayout() {
  const { theme, isDark } = useTheme();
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
      <Tabs.Screen name="two" options={{ href: null }} />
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
`\n
### "app\(tabs)\index.tsx"

```tsx
import { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/src/components/home/AppHeader';
import { DailyChallengeCard } from '@/src/components/home/DailyChallengeCard';
import { PracticeCard } from '@/src/components/home/PracticeCard';
import { ProgressCards } from '@/src/components/home/ProgressCards';
import { loadStatistics } from '@/src/storage/statistics';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { Statistics } from '@/src/types/statistics';

export default function HomeScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const fade = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : 8)).current;
  const [statistics, setStatistics] = useState<Statistics>({
    dayStreak: 0,
    puzzlesSolved: 0,
    bestScore: 0,
  });

  useEffect(() => {
    loadStatistics().then(setStatistics).catch(() => {});
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 280,
        easing: (value) => 1 - Math.pow(1 - value, 3),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, reduceMotion, translateY]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        accessibilityRole="scrollbar"
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top,
            paddingBottom: 65 + insets.bottom + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.inner,
            { width: '100%', maxWidth: 520, opacity: fade, transform: [{ translateY }] },
          ]}
        >
          <AppHeader />
          <View style={styles.hero}>
            <Text
              allowFontScaling
              style={[styles.heroTitle, { color: theme.primaryText }]}
            >
              {'Make every\nmove count.'}
            </Text>
            <Text
              allowFontScaling
              style={[styles.heroSubtitle, { color: theme.secondaryText }]}
            >
              A little challenge. A sharper mind.
            </Text>
          </View>
          <DailyChallengeCard />
          <View style={styles.practice}>
            <PracticeCard />
          </View>
          <ProgressCards statistics={statistics} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  inner: { alignSelf: 'center' },
  hero: {
    height: 98,
    paddingTop: 14,
  },
  heroTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -1,
  },
  heroSubtitle: {
    marginTop: 4,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  practice: { marginTop: 16 },
});
`\n
### "app\(tabs)\daily.tsx"

```tsx
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/src/theme/ThemeProvider';

export default function DailyPlaceholder() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={styles.back}
        >
          <Ionicons name="chevron-back" size={24} color={theme.primaryText} />
        </Pressable>
        <Text style={[styles.title, { color: theme.primaryText }]}>Daily challenge</Text>
      </View>
      <View style={styles.center}>
        <Text style={[styles.placeholder, { color: theme.primaryText }]}>Puzzle gameplay is coming soon.</Text>
        <Text style={[styles.caption, { color: theme.secondaryText }]}>This Phase 1 screen is ready for the next implementation phase.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { height: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 17, marginLeft: 4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 100 },
  placeholder: { fontFamily: 'Inter_700Bold', fontSize: 20, textAlign: 'center' },
  caption: { marginTop: 8, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
`\n
### "app\(tabs)\stats.tsx"

```tsx
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/src/theme/ThemeProvider';

export default function StatsScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <Text style={[styles.title, { color: theme.primaryText }]}>Stats</Text>
      <Text style={[styles.caption, { color: theme.secondaryText }]}>No achievements have been recorded yet.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 24 },
  title: { marginTop: 12, fontFamily: 'Inter_700Bold', fontSize: 30, lineHeight: 34 },
  caption: { marginTop: 8, fontFamily: 'Inter_400Regular', fontSize: 14 },
});
`\n
### "app\practice.tsx"

```tsx
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/src/theme/ThemeProvider';

export default function PracticePlaceholder() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={24} color={theme.primaryText} />
        </Pressable>
        <Text style={[styles.title, { color: theme.primaryText }]}>Practice mode</Text>
      </View>
      <View style={styles.center}>
        <Text style={[styles.placeholder, { color: theme.primaryText }]}>Practice puzzles are coming soon.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { height: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 17, marginLeft: 4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 100 },
  placeholder: { fontFamily: 'Inter_700Bold', fontSize: 20, textAlign: 'center' },
});
`\n
### "app\settings.tsx"

```tsx
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/src/theme/ThemeProvider';

export default function SettingsScreen() {
  const { theme, themeName, setThemeName } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}>
          <Ionicons name="chevron-back" size={24} color={theme.primaryText} />
        </Pressable>
        <Text style={[styles.title, { color: theme.primaryText }]}>Settings</Text>
      </View>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.primaryText }]}>Appearance</Text>
        <View style={styles.options}>
          {(['dark', 'light'] as const).map((name) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected: themeName === name }}
              onPress={() => setThemeName(name)}
              style={[
                styles.option,
                {
                  borderColor: themeName === name ? theme.primaryAccent : theme.border,
                  backgroundColor: theme.elevatedSurface,
                },
              ]}
            >
              <Text style={[styles.optionText, { color: theme.primaryText }]}>
                {name === 'dark' ? 'Dark' : 'Light'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { height: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 17, marginLeft: 4 },
  card: { marginHorizontal: 24, marginTop: 16, padding: 16, borderRadius: 17, borderWidth: 1 },
  cardTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, lineHeight: 20 },
  options: { flexDirection: 'row', gap: 12, marginTop: 12 },
  option: { height: 44, flex: 1, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
`\n
### "components\Themed.tsx"

```tsx
/**
 * Learn more about Light and Dark modes:
 * https://docs.expo.io/guides/color-schemes/
 */
import { Text as DefaultText, View as DefaultView } from 'react-native';
import type { ComponentProps } from 'react';

import { useColorScheme } from './useColorScheme';

import Colors from '@/constants/Colors';

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type TextProps = ThemeProps & ComponentProps<typeof DefaultText>;
export type ViewProps = ThemeProps & ComponentProps<typeof DefaultView>;

export function useThemeColor(
  props: { light?: string; dark?: string },
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark
) {
  const theme = useColorScheme();
  const colorFromProps = props[theme];

  if (colorFromProps) {
    return colorFromProps;
  } else {
    return Colors[theme][colorName];
  }
}

export function Text(props: TextProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return <DefaultText style={[{ color }, style]} {...otherProps} />;
}

export function View(props: ViewProps) {
  const { style, lightColor, darkColor, ...otherProps } = props;
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  return <DefaultView style={[{ backgroundColor }, style]} {...otherProps} />;
}
`\n
### "src\theme\colors.ts"

```ts
export type ThemeName = 'dark' | 'light';

export type ThemeColors = {
  name: ThemeName;
  background: string;
  surface: string;
  elevatedSurface: string;
  primaryAccent: string;
  secondaryMint: string;
  paleMint: string;
  primaryButtonText: string;
  primaryText: string;
  secondaryText: string;
  inactiveIcons: string;
  border: string;
  previewTiles: string;
  previewTileText: string;
  purpleAccent: string;
  lightPurple: string;
  purpleIconBackground: string;
  streakAccent: string;
  error: string;
  dailyChallengeBackground: string;
  bottomNavigation: string;
};

export const darkTheme: ThemeColors = {
  name: 'dark',
  background: '#0B1120',
  surface: '#151F31',
  elevatedSurface: '#182235',
  primaryAccent: '#34D399',
  secondaryMint: '#6EE7B7',
  paleMint: '#A7F3D0',
  primaryButtonText: '#052E23',
  primaryText: '#F8FAFC',
  secondaryText: '#94A3B8',
  inactiveIcons: '#64748B',
  border: '#29364B',
  previewTiles: '#243247',
  previewTileText: '#CBD5E1',
  purpleAccent: '#A78BFA',
  lightPurple: '#C4B5FD',
  purpleIconBackground: '#292443',
  streakAccent: '#FBBF24',
  error: '#FB7185',
  dailyChallengeBackground: '#153C36',
  bottomNavigation: '#101827',
};

export const lightTheme: ThemeColors = {
  name: 'light',
  background: '#F4F7F8',
  surface: '#FFFFFF',
  elevatedSurface: '#EEF3F5',
  primaryAccent: '#047857',
  secondaryMint: '#047857',
  paleMint: '#A7F3D0',
  primaryButtonText: '#FFFFFF',
  primaryText: '#0F172A',
  secondaryText: '#475569',
  inactiveIcons: '#64748B',
  border: '#DCE4EA',
  previewTiles: '#E2E8F0',
  previewTileText: '#1E293B',
  purpleAccent: '#6D28D9',
  lightPurple: '#8B5CF6',
  purpleIconBackground: '#EDE9FE',
  streakAccent: '#B45309',
  error: '#BE123C',
  dailyChallengeBackground: '#D1FAE5',
  bottomNavigation: '#FFFFFF',
};
`\n
### "src\theme\spacing.ts"

```ts
export const spacing = {
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  20: 20,
  24: 24,
  32: 32,
  40: 40,
  48: 48,
} as const;
`\n
### "src\theme\typography.ts"

```ts
export const typography = {
  brand: { fontSize: 27, lineHeight: 32, letterSpacing: -1.1, fontFamily: 'Inter_700Bold' },
  hero: { fontSize: 30, lineHeight: 34, letterSpacing: -1, fontFamily: 'Inter_700Bold' },
  featureCard: { fontSize: 25, lineHeight: 30, fontFamily: 'Inter_700Bold' },
  section: { fontSize: 17, lineHeight: 22, fontFamily: 'Inter_700Bold' },
  button: { fontSize: 16, lineHeight: 20, fontFamily: 'Inter_700Bold' },
  cardTitle: { fontSize: 16, lineHeight: 20, fontFamily: 'Inter_700Bold' },
  body: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_400Regular' },
  supporting: { fontSize: 13, lineHeight: 18, fontFamily: 'Inter_400Regular' },
  small: { fontSize: 12, lineHeight: 16, fontFamily: 'Inter_400Regular' },
  statValue: { fontSize: 25, lineHeight: 30, fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 11, lineHeight: 14, fontFamily: 'Inter_500Medium' },
  navigation: { fontSize: 11, lineHeight: 14, fontFamily: 'Inter_600SemiBold' },
  overline: { fontSize: 11, lineHeight: 14, letterSpacing: 0.9, fontFamily: 'Inter_700Bold' },
} as const;
`\n
### "src\theme\ThemeProvider.tsx"

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';

import { darkTheme, lightTheme, type ThemeColors, type ThemeName } from './colors';

type ThemeContextValue = {
  theme: ThemeColors;
  isDark: boolean;
  themeName: ThemeName;
  setThemeName: (name: ThemeName) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = 'sumora.theme';

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [themeName, setThemeNameState] = useState<ThemeName>('dark');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'dark' || saved === 'light') setThemeNameState(saved);
    });
  }, []);

  const setThemeName = (name: ThemeName) => {
    setThemeNameState(name);
    AsyncStorage.setItem(STORAGE_KEY, name).catch(() => {});
  };

  const value = useMemo(
    () => ({
      theme: themeName === 'dark' ? darkTheme : lightTheme,
      isDark: themeName === 'dark',
      themeName,
      setThemeName,
    }),
    [themeName],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
`\n
### "src\theme\index.ts"

```ts
export * from './colors';
export * from './spacing';
export * from './typography';
`\n
### "src\theme\config.ts"

```ts
export const APP_NAME = 'sumora';
`\n
### "src\types\statistics.ts"

```ts
export type Statistics = {
  dayStreak: number;
  puzzlesSolved: number;
  bestScore: number;
};
`\n
### "src\storage\statistics.ts"

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Statistics } from '@/src/types/statistics';

const STORAGE_KEY = 'sumora.statistics';

export const INITIAL_STATISTICS: Statistics = {
  dayStreak: 0,
  puzzlesSolved: 0,
  bestScore: 0,
};

export async function loadStatistics(): Promise<Statistics> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (!stored) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_STATISTICS));
    return INITIAL_STATISTICS;
  }

  try {
    const parsed = JSON.parse(stored) as Partial<Statistics>;
    return {
      dayStreak: typeof parsed.dayStreak === 'number' ? parsed.dayStreak : 0,
      puzzlesSolved: typeof parsed.puzzlesSolved === 'number' ? parsed.puzzlesSolved : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
    };
  } catch {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_STATISTICS));
    return INITIAL_STATISTICS;
  }
}
`\n
### "src\components\ui\PressableScale.tsx"

```tsx
import * as Haptics from 'expo-haptics';
import type { PropsWithChildren } from 'react';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import { Pressable } from 'react-native';
import Animated, { useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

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
  const reduceMotion = useReducedMotion();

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
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress?.(event);
      }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}
`\n
### "src\components\ui\PrimaryButton.tsx"

```tsx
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
`\n
### "src\components\home\AppHeader.tsx"

```tsx
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { APP_NAME } from '@/src/theme/config';
import { useTheme } from '@/src/theme/ThemeProvider';

export function AppHeader() {
  const { theme } = useTheme();
  const router = useRouter();

  return (
    <View style={styles.header}>
      <View style={styles.brand}>
        <View style={[styles.logo, { backgroundColor: theme.primaryAccent }]}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path d="M6 5.5V18.5M12 5.5V18.5M18 5.5V18.5M5.5 6H18.5M5.5 12H18.5M5.5 18H18.5" stroke={theme.name === 'dark' ? '#0B1120' : '#052E23'} strokeWidth={2.5} strokeLinecap="round" />
          </Svg>
        </View>
        <Text
          style={[
            styles.wordmark,
            { color: theme.primaryText, fontFamily: 'Inter_700Bold' },
          ]}
          allowFontScaling
        >
          {APP_NAME}
          <Text style={{ color: theme.primaryAccent }}>.</Text>
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open settings"
        onPress={() => router.push('/settings')}
        hitSlop={8}
        style={({ pressed }) => [
          styles.settings,
          {
            backgroundColor: theme.elevatedSurface,
            borderColor: theme.border,
            opacity: pressed ? 0.72 : 1,
          },
        ]}
      >
        <Ionicons name="settings-outline" size={22} color={theme.secondaryText} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontSize: 27,
    lineHeight: 32,
    letterSpacing: -1.1,
  },
  settings: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
`\n
### "src\components\home\PuzzlePreview.tsx"

```tsx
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
`\n
### "src\components\home\DailyChallengeCard.tsx"

```tsx
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { PrimaryButton } from '@/src/components/ui/PrimaryButton';
import { PuzzlePreview } from './PuzzlePreview';

export function DailyChallengeCard() {
  const { theme, isDark } = useTheme();
  const router = useRouter();
  const content = (
    <View style={styles.content}>
      <View style={styles.textBlock}>
        <View style={[styles.label, { backgroundColor: theme.dailyChallengeBackground }]}>
          <View style={[styles.dot, { backgroundColor: theme.secondaryMint }]} />
          <Text style={[styles.labelText, { color: theme.secondaryMint }]}>
            DAILY CHALLENGE
          </Text>
        </View>
        <Text style={[styles.title, { color: theme.primaryText }]}>Find your flow.</Text>
        <Text style={[styles.description, { color: theme.secondaryText }]}>
          Connect numbers. Hit the target.
        </Text>
      </View>

      <View style={styles.previewWrap}>
        <PuzzlePreview />
      </View>

      <PrimaryButton
        label="Play daily puzzle"
        onPress={() => router.push('/daily')}
        style={styles.button}
      />
    </View>
  );

  if (isDark) {
    return (
      <LinearGradient
        colors={['#141E30', '#0B1120']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, { borderColor: '#2A3B50' }]}
      >
        {content}
      </LinearGradient>
    );
  }

  return (
    <View style={[styles.card, { borderColor: theme.border, backgroundColor: theme.elevatedSurface }]}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 286,
    borderRadius: 24,
    borderWidth: 1,
  },
  content: { flex: 1, padding: 16 },
  textBlock: {},
  label: {
    height: 25,
    alignSelf: 'flex-start',
    borderRadius: 13,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: { width: 7, height: 7, borderRadius: 4, marginRight: 7 },
  labelText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.9,
  },
  title: {
    marginTop: 8,
    fontFamily: 'Inter_700Bold',
    fontSize: 25,
    lineHeight: 30,
  },
  description: {
    marginTop: 2,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
  },
  previewWrap: {
    height: 113,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: { marginTop: 4 },
});
`\n
### "src\components\home\PracticeCard.tsx"

```tsx
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { PressableScale } from '@/src/components/ui/PressableScale';

export function PracticeCard() {
  const { theme } = useTheme();
  const router = useRouter();

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Open practice mode"
      onPress={() => router.push('/practice')}
      scaleTo={0.98}
      style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <View style={[styles.icon, { backgroundColor: theme.purpleIconBackground }]}>
        <Ionicons name="infinite" size={25} color={theme.lightPurple} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: theme.primaryText }]}>Practice mode</Text>
        <Text style={[styles.description, { color: theme.secondaryText }]}>
          Unlimited puzzles, at your pace.
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.secondaryText} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 68,
    borderWidth: 1,
    borderRadius: 17,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, marginLeft: 14, marginRight: 8 },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    lineHeight: 20,
  },
  description: {
    marginTop: 4,
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
  },
});
`\n
### "src\components\home\ProgressCards.tsx"

```tsx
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
`\n
### "app.json"

```json
{
  "expo": {
    "name": "Sumora",
    "slug": "sumora",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/images/icon.png",
    "scheme": "sumora",
    "userInterfaceStyle": "automatic",
    "ios": {
      "supportsTablet": true
    },
    "android": {
      "adaptiveIcon": {
        "backgroundColor": "#E6F4FE",
        "foregroundImage": "./assets/images/android-icon-foreground.png",
        "backgroundImage": "./assets/images/android-icon-background.png",
        "monochromeImage": "./assets/images/android-icon-monochrome.png"
      },
      "predictiveBackGestureEnabled": false
    },
    "web": {
      "bundler": "metro",
      "output": "server",
      "favicon": "./assets/images/favicon.png"
    },
    "plugins": [
      "expo-router",
      [
        "expo-splash-screen",
        {
          "image": "./assets/images/splash-icon.png",
          "resizeMode": "contain",
          "backgroundColor": "#ffffff"
        }
      ]
    ],
    "experiments": {
      "typedRoutes": true
    }
  }
}
`\n
### "package.json"

```json
{
  "name": "857bf0d9-132b-4a01-a82d-66633dd6e52f",
  "version": "1.0.0",
  "main": "expo-router/entry",
  "dependencies": {
    "@expo-google-fonts/inter": "^0.4.3",
    "@expo/vector-icons": "^15.0.2",
    "@react-native-async-storage/async-storage": "2.2.0",
    "expo": "~58.1.3",
    "expo-constants": "~58.0.16",
    "expo-font": "~58.0.12",
    "expo-haptics": "~58.0.8",
    "expo-linear-gradient": "~58.0.4",
    "expo-linking": "~58.0.17",
    "expo-router": "~58.1.0",
    "expo-splash-screen": "~58.0.15",
    "expo-status-bar": "~58.0.6",
    "expo-symbols": "~58.0.5",
    "expo-web-browser": "~58.1.0",
    "react": "19.3.0",
    "react-dom": "19.3.0",
    "react-native": "0.88.2",
    "react-native-reanimated": "4.7.1",
    "react-native-safe-area-context": "~5.11.1",
    "react-native-screens": "~4.31.0",
    "react-native-svg": "15.16.0",
    "react-native-web": "~0.21.4",
    "react-native-worklets": "0.13.0"
  },
  "devDependencies": {
    "@types/react": "~19.3.0",
    "typescript": "~6.0.3"
  },
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web",
    "typecheck": "tsc --noEmit",
    "check": "npx expo install --check"
  },
  "private": true
}
`\n
### "tsconfig.json"

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": [
        "./*"
      ]
    }
  },
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".expo/types/**/*.ts",
    "expo-env.d.ts"
  ]
}
`\n
### "docs\design\home-screen.md"

```md
# Home screen

The Phase 1 Sumora home screen uses the centralized dark and light theme tokens in `src/theme`.

## Appearance

- Dark is the initial theme.
- The 390 dp reference layout uses 24 dp horizontal padding and a 342 dp content width.
- Content is capped at 520 dp and remains horizontally centered on tablets.
- The header, hero, daily challenge card, practice card, progress section, and custom bottom navigation follow the supplied visual specification.
- The puzzle preview is programmatically rendered and contains exactly 12 tiles.
- The selected path connects the 4 at row 1, column 2, the 3 at row 2, column 2, and the 5 at row 2, column 3.

## Behavior

- Statistics are initialized to zero and stored with AsyncStorage.
- Settings opens `app/settings.tsx` and supports dark/light appearance selection.
- Daily challenge and practice open honest development placeholders.
- Home, Daily, and Stats use the custom Expo Router tab layout.
- The layout supports safe-area insets and 65 dp navigation plus the bottom inset.

## Testing

- Run `npm run typecheck`.
- Run `npm run check`.
- Run `npm start`, scan the Expo QR code with your iPhone camera, and open in Expo Go.
- Verify 320, 375, 390, and 430 dp widths, both themes, and safe-area behavior.
`\n