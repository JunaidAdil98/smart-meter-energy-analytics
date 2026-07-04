import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenBackground } from "@/components/ScreenBackground";
import { BirthDetailsForm, type BirthDetailsFormValue } from "@/components/BirthDetailsForm";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, spacing, typography } from "@/lib/theme";
import { computeMyChart } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { OnboardingStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<OnboardingStackParamList, "BirthDetails">;

export function BirthDetailsScreen({ navigation }: Props) {
  const [displayName, setDisplayName] = useState("");
  const [details, setDetails] = useState<Partial<BirthDetailsFormValue>>({ birthTime: "12:00" });
  const [submitting, setSubmitting] = useState(false);
  const setMyChart = useAppStore((s) => s.setMyChart);

  const canSubmit = Boolean(details.birthDate && details.birthCity && details.birthTz);

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const { chart } = await computeMyChart({
        displayName: displayName || undefined,
        birthDate: details.birthDate!,
        birthTime: details.birthTime ?? null,
        birthCity: details.birthCity!,
        birthLat: details.birthLat!,
        birthLng: details.birthLng!,
        birthTz: details.birthTz!,
      });
      setMyChart(chart);
    } catch (err) {
      Alert.alert("Couldn't build your chart", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Your birth details</Text>
          <Text style={styles.subtitle}>
            Your Sun, Moon, and rising sign come from the exact moment and place you were born. The more precise
            the time, the more precise your chart — down to which house each planet falls in.
          </Text>
          <View style={styles.form}>
            <BirthDetailsForm value={details} onChange={setDetails} nameValue={displayName} onNameChange={setDisplayName} />
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <PrimaryButton label="Reveal my chart" onPress={handleSubmit} loading={submitting} disabled={!canSubmit} />
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing(6), paddingBottom: spacing(10) },
  title: { ...typography.title, color: colors.textPrimary, marginBottom: spacing(2) },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing(6) },
  form: { gap: spacing(4) },
  footer: { padding: spacing(6), paddingTop: 0 },
});
