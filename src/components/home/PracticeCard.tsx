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
