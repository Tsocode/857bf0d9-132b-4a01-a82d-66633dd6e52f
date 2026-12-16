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
