import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenBackground } from "@/components/ScreenBackground";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, spacing, typography } from "@/lib/theme";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { OnboardingStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<OnboardingStackParamList, "Welcome">;

export function WelcomeScreen({ navigation }: Props) {
  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.glyph}>✦</Text>
          <Text style={styles.title}>Synastry</Text>
          <Text style={styles.subtitle}>
            See your chart. Check the connection. Understand why it just works — or why it doesn't.
          </Text>
        </View>
        <View style={styles.footer}>
          <PrimaryButton label="Get started" onPress={() => navigation.navigate("BirthDetails")} />
          <Text style={styles.disclaimer}>For entertainment and reflection — not advice.</Text>
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "space-between", padding: spacing(6) },
  hero: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing(3) },
  glyph: { fontSize: 40, color: colors.accent },
  title: { ...typography.display, color: colors.textPrimary },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
    maxWidth: 300,
  },
  footer: { gap: spacing(3), alignItems: "center" },
  disclaimer: { ...typography.caption, color: colors.textMuted },
});
