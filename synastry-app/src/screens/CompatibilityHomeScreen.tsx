import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Card } from "@/components/Card";
import { PrimaryButton } from "@/components/PrimaryButton";
import { colors, spacing, typography } from "@/lib/theme";
import { usePeople } from "@/hooks/usePeople";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CompatibilityStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<CompatibilityStackParamList, "CompatibilityHome">;

export function CompatibilityHomeScreen({ navigation }: Props) {
  const { people, loading } = usePeople();

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Text style={styles.title}>Compatibility</Text>
          <Text style={styles.subtitle}>Add anyone — see the synastry between your charts.</Text>
        </View>

        <FlatList
          contentContainerStyle={styles.list}
          data={people}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <PrimaryButton label="+ Check someone new" onPress={() => navigation.navigate("AddPerson")} style={styles.cta} />
          }
          ListEmptyComponent={
            !loading ? (
              <Card style={styles.emptyCard}>
                <Text style={styles.emptyText}>No one saved yet. Add your first compatibility check above.</Text>
              </Card>
            ) : null
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => navigation.navigate("PersonDetail", { person: item })}>
              <Card style={styles.personCard}>
                <Text style={styles.personName}>{item.name}</Text>
                <Text style={styles.personMeta}>{item.relationshipLabel ?? "Saved person"}</Text>
              </Card>
            </Pressable>
          )}
        />
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: spacing(6), paddingBottom: spacing(2) },
  title: { ...typography.display, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textSecondary, marginTop: spacing(1) },
  list: { padding: spacing(6), paddingTop: spacing(2), gap: spacing(3) },
  cta: { marginBottom: spacing(3) },
  emptyCard: { alignItems: "center" },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: "center" },
  personCard: { marginBottom: spacing(3) },
  personName: { ...typography.subtitle, color: colors.textPrimary },
  personMeta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
});
