import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Card } from "@/components/Card";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, spacing, typography } from "@/lib/theme";
import { ApiError, runSynastryForSavedPerson } from "@/lib/api";
import type { NativeStackScreenProps, NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { CompositeNavigationProp } from "@react-navigation/native";
import type { CompatibilityStackParamList, RootStackParamList } from "@/navigation/types";

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<CompatibilityStackParamList, "PersonDetail">,
  NativeStackNavigationProp<RootStackParamList>
>;
type Props = NativeStackScreenProps<CompatibilityStackParamList, "PersonDetail">;

export function PersonDetailScreen({ route, navigation }: Omit<Props, "navigation"> & { navigation: Nav }) {
  const { person } = route.params;
  const [loading, setLoading] = useState(false);

  async function handleViewCompatibility() {
    setLoading(true);
    try {
      const result = await runSynastryForSavedPerson(person.id);
      navigation.navigate("SynastryResult", { result, personId: person.id });
    } catch (err) {
      if (err instanceof ApiError && err.code === "FREE_TIER_LIMIT") {
        navigation.navigate("Paywall", { reason: err.message });
      } else {
        Alert.alert("Couldn't load compatibility", err instanceof Error ? err.message : "Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.content}>
          <Text style={styles.name}>{person.name}</Text>
          <Text style={styles.meta}>{person.relationshipLabel ?? "Saved person"}</Text>

          <Card style={styles.infoCard}>
            <InfoRow label="Born" value={person.birthDate} />
            <InfoRow label="Time" value={person.birthTime ?? "Unknown"} />
            <InfoRow label="Place" value={person.birthCity} />
            {person.chart && (
              <InfoRow label="Sun / Moon" value={`${sunSign(person)} / ${moonSign(person)}`} />
            )}
          </Card>

          <PrimaryButton label="View compatibility" onPress={handleViewCompatibility} loading={loading} />
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function sunSign(person: Props["route"]["params"]["person"]) {
  return person.chart?.planets.find((p) => p.planet === "Sun")?.sign ?? "—";
}
function moonSign(person: Props["route"]["params"]["person"]) {
  return person.chart?.planets.find((p) => p.planet === "Moon")?.sign ?? "—";
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing(6), gap: spacing(4) },
  name: { ...typography.display, color: colors.textPrimary },
  meta: { ...typography.body, color: colors.textSecondary, marginTop: -spacing(2) },
  infoCard: { gap: spacing(2) },
  infoRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: spacing(1) },
  infoLabel: { ...typography.caption, color: colors.textMuted },
  infoValue: { ...typography.caption, color: colors.textPrimary },
});
