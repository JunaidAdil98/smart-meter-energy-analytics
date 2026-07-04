import { StyleSheet, Text, View } from "react-native";
import { colors, PLANET_GLYPHS, SIGN_COLORS, SIGN_GLYPHS, spacing, typography } from "@/lib/theme";
import type { PlanetPlacement } from "@/types/astrology";

const HOUSE_LABELS = [
  "", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th",
];

export function PlacementRow({ placement }: { placement: PlanetPlacement }) {
  return (
    <View style={styles.row}>
      <Text style={styles.glyph}>{PLANET_GLYPHS[placement.planet]}</Text>
      <View style={styles.textCol}>
        <Text style={styles.planet}>{placement.planet}</Text>
        <Text style={styles.detail}>
          {Math.floor(placement.degreeInSign)}° {placement.sign}
          {placement.house ? ` · ${HOUSE_LABELS[placement.house]} house` : ""}
          {placement.retrograde ? " · ℞" : ""}
        </Text>
      </View>
      <Text style={[styles.signGlyph, { color: SIGN_COLORS[placement.sign] }]}>{SIGN_GLYPHS[placement.sign]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: spacing(2.5) },
  glyph: { fontSize: 20, width: 32, color: colors.textPrimary },
  textCol: { flex: 1 },
  planet: { ...typography.subtitle, color: colors.textPrimary },
  detail: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  signGlyph: { fontSize: 18 },
});
