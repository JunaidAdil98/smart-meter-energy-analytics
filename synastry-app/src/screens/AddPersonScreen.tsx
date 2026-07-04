import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenBackground } from "@/components/ScreenBackground";
import { BirthDetailsForm, type BirthDetailsFormValue } from "@/components/BirthDetailsForm";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, spacing, typography } from "@/lib/theme";
import { ApiError, runSynastryForNewPerson } from "@/lib/api";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CompatibilityStackParamList } from "@/navigation/types";
import { useNavigation } from "@react-navigation/native";
import type { CompositeNavigationProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/types";

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<CompatibilityStackParamList, "AddPerson">,
  NativeStackNavigationProp<RootStackParamList>
>;

const RELATIONSHIP_OPTIONS = ["Partner", "Crush", "Friend", "Family"];

export function AddPersonScreen() {
  const navigation = useNavigation<Nav>();
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState<string>("Partner");
  const [details, setDetails] = useState<Partial<BirthDetailsFormValue>>({ birthTime: "12:00" });
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = Boolean(name.trim() && details.birthDate && details.birthCity && details.birthTz);

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const result = await runSynastryForNewPerson({
        name: name.trim(),
        relationshipLabel: relationship,
        birthDate: details.birthDate!,
        birthTime: details.birthTime ?? null,
        birthCity: details.birthCity!,
        birthLat: details.birthLat!,
        birthLng: details.birthLng!,
        birthTz: details.birthTz!,
      });
      navigation.replace("SynastryResult", { result });
    } catch (err) {
      if (err instanceof ApiError && err.code === "FREE_TIER_LIMIT") {
        navigation.navigate("Paywall", { reason: err.message });
      } else {
        Alert.alert("Couldn't compute compatibility", err instanceof Error ? err.message : "Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Add someone</Text>
          <Text style={styles.subtitle}>Enter their birth details to see how your charts connect.</Text>

          <View style={styles.chipsRow}>
            {RELATIONSHIP_OPTIONS.map((option) => (
              <RelationshipChip
                key={option}
                label={option}
                selected={relationship === option}
                onPress={() => setRelationship(option)}
              />
            ))}
          </View>

          <View style={styles.form}>
            <BirthDetailsForm value={details} onChange={setDetails} nameValue={name} onNameChange={setName} />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton label="See compatibility" onPress={handleSubmit} loading={submitting} disabled={!canSubmit} />
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function RelationshipChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Text
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing(6), paddingBottom: spacing(10) },
  title: { ...typography.title, color: colors.textPrimary, marginBottom: spacing(1) },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing(4) },
  chipsRow: { flexDirection: "row", gap: spacing(2), marginBottom: spacing(4), flexWrap: "wrap" },
  chip: {
    ...typography.caption,
    color: colors.textSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: spacing(2),
    paddingHorizontal: spacing(4),
    overflow: "hidden",
  },
  chipSelected: { backgroundColor: colors.accentSoft, color: colors.accent, borderColor: colors.accent },
  form: { gap: spacing(4) },
  footer: { padding: spacing(6), paddingTop: 0 },
});
