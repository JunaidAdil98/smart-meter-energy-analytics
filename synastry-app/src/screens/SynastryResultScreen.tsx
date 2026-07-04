import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Card } from "@/components/Card";
import { CompatibilityScoreRing } from "@/components/CompatibilityScoreRing";
import { colors, PLANET_GLYPHS, spacing, typography } from "@/lib/theme";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CompatibilityStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<CompatibilityStackParamList, "SynastryResult">;

const NATURE_COLOR = { harmonious: colors.success, tense: colors.rose, neutral: colors.textMuted } as const;

export function SynastryResultScreen({ route }: Props) {
  const { result } = route.params;
  const tightestAspects = [...result.aspects].sort((a, b) => a.orb - b.orb).slice(0, 6);

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.name}>You & {result.person.name}</Text>
          <View style={styles.ringWrap}>
            <CompatibilityScoreRing score={result.score} />
          </View>
          <Text style={styles.headline}>{result.reading.headline}</Text>

          <ReadingCard title="Love" body={result.reading.love} />
          <ReadingCard title="Communication" body={result.reading.communication} />
          <ReadingCard title="Friction Points" body={result.reading.friction} />
          <ReadingCard title="Advice" body={result.reading.advice} />

          <Card style={styles.aspectsCard}>
            <Text style={styles.sectionLabel}>KEY ASPECTS</Text>
            {tightestAspects.map((a, i) => (
              <View key={i} style={styles.aspectRow}>
                <Text style={styles.aspectText}>
                  {PLANET_GLYPHS[a.planetA]} {a.planetA} {a.type} {PLANET_GLYPHS[a.planetB]} {a.planetB}
                </Text>
                <View style={[styles.natureDot, { backgroundColor: NATURE_COLOR[a.nature] }]} />
              </View>
            ))}
          </Card>
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

function ReadingCard({ title, body }: { title: string; body: string }) {
  return (
    <Card style={styles.readingCard}>
      <Text style={styles.readingTitle}>{title}</Text>
      <Text style={styles.readingBody}>{body}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing(6), paddingBottom: spacing(12), gap: spacing(4) },
  name: { ...typography.title, color: colors.textPrimary, textAlign: "center" },
  ringWrap: { alignItems: "center", marginVertical: spacing(3) },
  headline: {
    ...typography.subtitle,
    color: colors.gold,
    textAlign: "center",
    marginBottom: spacing(2),
  },
  readingCard: { gap: spacing(1) },
  readingTitle: { ...typography.subtitle, color: colors.accent },
  readingBody: { ...typography.body, color: colors.textPrimary },
  aspectsCard: { gap: spacing(2) },
  sectionLabel: { ...typography.label, color: colors.textMuted, marginBottom: spacing(1) },
  aspectRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing(1) },
  aspectText: { ...typography.caption, color: colors.textPrimary },
  natureDot: { width: 8, height: 8, borderRadius: 4 },
});
