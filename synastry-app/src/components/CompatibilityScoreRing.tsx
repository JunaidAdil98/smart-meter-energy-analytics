import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { colors, typography } from "@/lib/theme";

export function CompatibilityScoreRing({ score, size = 140 }: { score: number; size?: number }) {
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, score)) / 100;
  const dashOffset = circumference * (1 - progress);
  const color = score >= 70 ? colors.success : score >= 45 ? colors.gold : colors.rose;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.border}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.centerLabel]}>
        <Text style={styles.score}>{score}</Text>
        <Text style={styles.outOf}>/ 100</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerLabel: { alignItems: "center", justifyContent: "center" },
  score: { ...typography.display, color: colors.textPrimary },
  outOf: { ...typography.caption, color: colors.textMuted, marginTop: -4 },
});
