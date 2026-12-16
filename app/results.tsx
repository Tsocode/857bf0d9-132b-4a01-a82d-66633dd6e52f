import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ResultsScreen } from '@/src/components/results/ResultsScreen';
import type { ResultSnapshot } from '@/src/game/results';
import { loadResult } from '@/src/storage/results';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function ResultsRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [result, setResult] = useState<ResultSnapshot | null>(null);
  const [loaded, setLoaded] = useState(!id);
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    if (!id) return;
    loadResult(id).then((saved) => {
      if (active) {
        setResult(saved);
        setLoaded(true);
      }
    }).catch(() => {
      if (active) setLoaded(true);
    });
    return () => { active = false; };
  }, [id]);

  if (!loaded) {
    return <View style={[styles.screen, { backgroundColor: theme.background }]} />;
  }
  if (!result) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        <View style={styles.missing}>
          <Text style={[styles.missingTitle, { color: theme.primaryText }]}>Result unavailable</Text>
          <Text style={[styles.missingText, { color: theme.secondaryText }]}>This result could not be recovered from local storage.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={[styles.home, { backgroundColor: theme.primaryAccent }]}>
            <Text style={[styles.homeText, { color: theme.primaryButtonText }]}>Return home</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return <ResultsScreen result={result} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  missingTitle: { fontFamily: 'Inter_700Bold', fontSize: 20 },
  missingText: { marginTop: 8, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  home: { width: '100%', height: 54, marginTop: 20, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  homeText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
});
