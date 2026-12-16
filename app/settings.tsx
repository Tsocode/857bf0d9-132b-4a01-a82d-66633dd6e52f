import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/src/theme/ThemeProvider';

export default function SettingsScreen() {
  const { theme, themeName, setThemeName } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [hapticsEnabled, setHapticsEnabled] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('sumora.haptics').then((value) => setHapticsEnabled(value !== 'off'));
  }, []);

  const setHaptics = (enabled: boolean) => {
    setHapticsEnabled(enabled);
    AsyncStorage.setItem('sumora.haptics', enabled ? 'on' : 'off').catch(() => {});
  };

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
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.primaryText }]}>Haptics</Text>
          <View style={styles.options}>
            {([true, false] as const).map((enabled) => (
              <Pressable
                key={String(enabled)}
                accessibilityRole="button"
                accessibilityState={{ selected: hapticsEnabled === enabled }}
                onPress={() => setHaptics(enabled)}
                style={[
                  styles.option,
                  {
                    borderColor: hapticsEnabled === enabled ? theme.primaryAccent : theme.border,
                    backgroundColor: theme.elevatedSurface,
                  },
                ]}
              >
                <Text style={[styles.optionText, { color: theme.primaryText }]}>
                  {enabled ? 'On' : 'Off'}
                </Text>
              </Pressable>
            ))}
          </View>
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
