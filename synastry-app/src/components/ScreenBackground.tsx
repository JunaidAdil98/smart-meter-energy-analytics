import { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { colors } from "@/lib/theme";

/** Flat deep-night backdrop shared by every screen — no gradients, keeps things fast. */
export function ScreenBackground({ children }: PropsWithChildren) {
  return <View style={styles.container}>{children}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
});
