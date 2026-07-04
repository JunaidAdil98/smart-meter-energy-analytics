import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Card } from "@/components/Card";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, spacing, typography } from "@/lib/theme";
import { fetchDailyReading } from "@/lib/api";
import { registerForDailyPush } from "@/lib/notifications";
import { useAppStore } from "@/store/useAppStore";
import type { DailyResult } from "@/types/astrology";
import type { RootStackParamList } from "@/navigation/types";

const FOCUS_LABEL: Record<DailyResult["reading"]["focusArea"], string> = {
  love: "Love",
  work: "Work",
  energy: "Energy",
  reflection: "Reflection",
};

export function DailyScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isPro = useAppStore((s) => s.isPro);
  const [result, setResult] = useState<DailyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    registerForDailyPush().catch(() => {});
    fetchDailyReading()
      .then(setResult)
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load today's reading."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.title}>Today</Text>
          <Text style={styles.date}>{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</Text>

          {loading && <ActivityIndicator style={{ marginTop: spacing(8) }} color={colors.accent} />}
          {error && !loading && <Text style={styles.error}>{error}</Text>}

          {result && (
            <>
              <Card style={styles.card}>
                <Text style={styles.focus}>{FOCUS_LABEL[result.reading.focusArea]}</Text>
                <Text style={styles.headline}>{result.reading.headline}</Text>
                <Text style={styles.body}>{result.reading.body}</Text>
              </Card>

              {result.tier === "basic" && (
                <Card style={styles.upsellCard}>
                  <Text style={styles.upsellText}>
                    This is your basic daily. Unlock full transit-by-transit readings with Synastry Plus.
                  </Text>
                  <PrimaryButton
                    label="See Synastry Plus"
                    variant="secondary"
                    onPress={() => navigation.navigate("Paywall", { reason: "Unlock your full daily transits" })}
                  />
                </Card>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing(6), paddingBottom: spacing(12), gap: spacing(4) },
  title: { ...typography.display, color: colors.textPrimary },
  date: { ...typography.body, color: colors.textMuted, marginTop: -spacing(2) },
  card: { gap: spacing(2) },
  focus: { ...typography.label, color: colors.accent },
  headline: { ...typography.title, color: colors.textPrimary },
  body: { ...typography.body, color: colors.textPrimary },
  error: { ...typography.body, color: colors.danger, marginTop: spacing(6) },
  upsellCard: { gap: spacing(3), backgroundColor: colors.accentSoft, borderColor: "transparent" },
  upsellText: { ...typography.body, color: colors.textPrimary },
});
