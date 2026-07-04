import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Card } from "@/components/Card";
import { ChartWheel } from "@/components/ChartWheel";
import { PlacementRow } from "@/components/PlacementRow";
import { colors, spacing, typography } from "@/lib/theme";
import { useAppStore } from "@/store/useAppStore";

export function MyChartScreen() {
  const chart = useAppStore((s) => s.myChart);

  if (!chart) {
    return (
      <ScreenBackground>
        <SafeAreaView style={styles.center}>
          <Text style={styles.emptyText}>Building your chart…</Text>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  const sun = chart.planets.find((p) => p.planet === "Sun");
  const moon = chart.planets.find((p) => p.planet === "Moon");

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.header}>My Chart</Text>

          <View style={styles.bigThree}>
            <BigThreeChip label="Sun" value={sun?.sign} />
            <BigThreeChip label="Moon" value={moon?.sign} />
            <BigThreeChip label="Rising" value={chart.angles.ascendantSign ?? "Unknown"} />
          </View>

          {!chart.hasAccurateTime && (
            <Card style={styles.noticeCard}>
              <Text style={styles.noticeText}>
                Your rising sign and houses are hidden because your exact birth time isn't set. Add it from
                onboarding for your full chart.
              </Text>
            </Card>
          )}

          <View style={styles.wheelWrap}>
            <ChartWheel planets={chart.planets} angles={chart.angles} />
          </View>

          {chart.reading.map((section) => (
            <Card key={section.title} style={styles.readingCard}>
              <Text style={styles.readingTitle}>{section.title}</Text>
              <Text style={styles.readingBody}>{section.body}</Text>
            </Card>
          ))}

          <Card style={styles.placementsCard}>
            <Text style={styles.sectionLabel}>PLACEMENTS</Text>
            {chart.planets.map((p) => (
              <PlacementRow key={p.planet} placement={p} />
            ))}
          </Card>
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function BigThreeChip({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipLabel}>{label}</Text>
      <Text style={styles.chipValue}>{value ?? "—"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { ...typography.body, color: colors.textSecondary },
  scroll: { padding: spacing(6), paddingBottom: spacing(12), gap: spacing(4) },
  header: { ...typography.display, color: colors.textPrimary },
  bigThree: { flexDirection: "row", gap: spacing(3) },
  chip: {
    flex: 1,
    backgroundColor: colors.bgElevated,
    borderRadius: 16,
    paddingVertical: spacing(3),
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipLabel: { ...typography.label, color: colors.textMuted },
  chipValue: { ...typography.subtitle, color: colors.accent, marginTop: 4 },
  noticeCard: { backgroundColor: colors.accentSoft, borderColor: "transparent" },
  noticeText: { ...typography.caption, color: colors.textPrimary },
  wheelWrap: { alignItems: "center", marginVertical: spacing(2) },
  readingCard: { gap: spacing(1) },
  readingTitle: { ...typography.subtitle, color: colors.gold },
  readingBody: { ...typography.body, color: colors.textPrimary },
  placementsCard: {},
  sectionLabel: { ...typography.label, color: colors.textMuted, marginBottom: spacing(1) },
});
