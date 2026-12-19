import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMonetization } from '@/src/hooks/useMonetization';
import { purchaseAdRemoval, restorePurchases } from '@/src/services/monetization/purchases';
import { useTheme } from '@/src/theme/ThemeProvider';
import { BRAND } from '@/src/theme/config';

export default function TallyBlastPlusScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const monetization = useMonetization();
  const [message, setMessage] = useState<string | null>(null);

  const explainUnavailable = async (operation: 'purchase' | 'restore') => {
    const result = operation === 'purchase' ? await purchaseAdRemoval() : await restorePurchases();
    setMessage(result.status === 'unsupported'
      ? 'Purchases are not supported on this platform.'
      : 'Purchases are not configured in this build. No charge was made.');
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={[styles.brand, { color: theme.primaryAccent }]}>{BRAND.name}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.close}>
          <Ionicons name="close" size={22} color={theme.secondaryText} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={[styles.crown, { backgroundColor: theme.purpleIconBackground }]}>
            <MaterialCommunityIcons name="crown-outline" size={31} color={theme.purpleAccent} />
          </View>
          <Text style={[styles.title, { color: theme.primaryText }]}>{BRAND.premiumName}</Text>
          <Text style={[styles.subtitle, { color: theme.secondaryText }]}>More fun. Fewer interruptions.</Text>
        </View>

        <View style={[styles.benefits, { backgroundColor: theme.surface }]}>
          <Benefit text="Remove automatic advertisements" color={theme.primaryText} accent={theme.primaryAccent} />
          <Benefit text="Bonus hints without advertisements" color={theme.primaryText} accent={theme.primaryAccent} />
          <Benefit text="Permanent purchase" color={theme.primaryText} accent={theme.primaryAccent} />
          <Benefit text="No monthly subscription" color={theme.primaryText} accent={theme.primaryAccent} />
        </View>

        <View style={styles.priceBlock}>
          <Text style={[styles.priceCaption, { color: theme.secondaryText }]}>Store pricing will appear when purchases are available.</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: monetization.purchases !== 'ready' }}
          disabled={monetization.purchases !== 'ready'}
          onPress={() => { void explainUnavailable('purchase'); }}
          style={[styles.purchaseButton, { backgroundColor: theme.primaryAccent, opacity: monetization.purchases === 'ready' ? 1 : 0.56 }]}
        >
          <Text style={[styles.purchaseLabel, { color: theme.primaryButtonText }]}>
            {monetization.purchases === 'ready' ? `Unlock ${BRAND.premiumName}` : 'Purchases not available yet'}
          </Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { void explainUnavailable('restore'); }} style={styles.restoreButton}>
          <Text style={[styles.restoreLabel, { color: theme.secondaryText }]}>Restore purchases</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={styles.restoreButton}>
          <Text style={[styles.restoreLabel, { color: theme.secondaryText }]}>Continue with free version</Text>
        </Pressable>
        {message ? <Text accessibilityRole="alert" style={[styles.message, { color: theme.secondaryText }]}>{message}</Text> : null}
      </ScrollView>
    </View>
  );
}

function Benefit({ text, color, accent }: { text: string; color: string; accent: string }) {
  return (
    <View style={styles.benefit}>
      <Ionicons name="checkmark-circle-outline" size={15} color={accent} />
      <Text style={[styles.benefitText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { height: 48, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontFamily: 'Fredoka_700Bold', fontSize: 16 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  hero: { alignItems: 'center', paddingTop: 16, paddingBottom: 20 },
  crown: { width: 88, height: 88, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  title: { fontFamily: 'Fredoka_700Bold', fontSize: 30, lineHeight: 36 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, marginTop: 6 },
  benefits: { borderRadius: 20, padding: 16, gap: 12 },
  benefit: { minHeight: 20, flexDirection: 'row', alignItems: 'center', gap: 8 },
  benefitText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 },
  priceBlock: { alignItems: 'center', marginTop: 18, marginBottom: 14 },
  priceCaption: { fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' },
  purchaseButton: { minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  purchaseLabel: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  restoreButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  restoreLabel: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  message: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 8 },
});
