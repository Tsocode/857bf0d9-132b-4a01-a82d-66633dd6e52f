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
