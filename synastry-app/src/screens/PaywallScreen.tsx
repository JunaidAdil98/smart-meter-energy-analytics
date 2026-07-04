import { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { PurchasesOffering, PurchasesPackage } from "react-native-purchases";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Card } from "@/components/Card";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, spacing, typography } from "@/lib/theme";
import { getOfferings, purchasePackage, restorePurchases } from "@/lib/revenuecat";
import { useAppStore } from "@/store/useAppStore";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<RootStackParamList, "Paywall">;

const FEATURES = [
  "Unlimited compatibility checks",
  "Full daily transit readings, not just the basics",
  "Deeper, more detailed love & friction readings",
  "Save your whole People library",
];

export function PaywallScreen({ route, navigation }: Props) {
  const reason = route.params?.reason;
  const setIsPro = useAppStore((s) => s.setIsPro);
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [purchasing, setPurchasing] = useState(false);
  const [loadingOfferings, setLoadingOfferings] = useState(true);

  useEffect(() => {
    getOfferings()
      .then(setOffering)
      .catch(() => setOffering(null))
      .finally(() => setLoadingOfferings(false));
  }, []);

  async function handlePurchase(pkg: PurchasesPackage) {
    setPurchasing(true);
    try {
      const isPro = await purchasePackage(pkg);
      setIsPro(isPro);
      if (isPro) navigation.goBack();
    } catch (err) {
      const isCancelled = (err as { userCancelled?: boolean })?.userCancelled;
      if (!isCancelled) {
        Alert.alert("Purchase failed", err instanceof Error ? err.message : "Please try again.");
      }
    } finally {
      setPurchasing(false);
    }
  }

  async function handleRestore() {
    setPurchasing(true);
    try {
      const isPro = await restorePurchases();
      setIsPro(isPro);
      if (isPro) navigation.goBack();
      else Alert.alert("Nothing to restore", "We couldn't find an active subscription for this account.");
    } catch (err) {
      Alert.alert("Restore failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setPurchasing(false);
    }
  }

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.eyebrow}>SYNASTRY PLUS</Text>
          <Text style={styles.title}>Go deeper</Text>
          {reason && <Text style={styles.reason}>{reason}</Text>}

          <View style={styles.features}>
            {FEATURES.map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <Text style={styles.featureDot}>✦</Text>
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>

          {loadingOfferings && <Text style={styles.loadingText}>Loading plans…</Text>}

          {offering?.availablePackages.map((pkg) => (
            <Card key={pkg.identifier} style={styles.packageCard}>
              <Text style={styles.packageTitle}>{pkg.product.title}</Text>
              <Text style={styles.packagePrice}>{pkg.product.priceString}</Text>
              <PrimaryButton
                label={`Subscribe — ${pkg.product.priceString}`}
                onPress={() => handlePurchase(pkg)}
                loading={purchasing}
              />
            </Card>
          ))}

          {!loadingOfferings && !offering && (
            <Text style={styles.loadingText}>
              Plans aren't available right now — check your RevenueCat offering configuration.
            </Text>
          )}

          <PrimaryButton label="Restore purchases" variant="ghost" onPress={handleRestore} disabled={purchasing} />
          <PrimaryButton label="Not now" variant="ghost" onPress={() => navigation.goBack()} disabled={purchasing} />
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing(6), paddingBottom: spacing(12), gap: spacing(3) },
  eyebrow: { ...typography.label, color: colors.gold },
  title: { ...typography.display, color: colors.textPrimary },
  reason: { ...typography.body, color: colors.textSecondary },
  features: { gap: spacing(2), marginVertical: spacing(4) },
  featureRow: { flexDirection: "row", alignItems: "center", gap: spacing(2) },
  featureDot: { color: colors.accent },
  featureText: { ...typography.body, color: colors.textPrimary },
  loadingText: { ...typography.body, color: colors.textMuted, textAlign: "center", marginVertical: spacing(4) },
  packageCard: { gap: spacing(2), marginBottom: spacing(3) },
  packageTitle: { ...typography.subtitle, color: colors.textPrimary },
  packagePrice: { ...typography.body, color: colors.textSecondary },
});
