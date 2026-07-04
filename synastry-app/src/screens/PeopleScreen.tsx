import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { ScreenBackground } from "@/components/ScreenBackground";
import { Card } from "@/components/Card";
import { colors, spacing, typography } from "@/lib/theme";
import { usePeople } from "@/hooks/usePeople";
import type { MainTabParamList } from "@/navigation/types";

type Nav = BottomTabNavigationProp<MainTabParamList, "People">;

export function PeopleScreen() {
  const navigation = useNavigation<Nav>();
  const { people, loading, refresh } = usePeople();

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.container} edges={["top"]}>
        <Text style={styles.title}>People</Text>
        <FlatList
          contentContainerStyle={styles.list}
          data={people}
          keyExtractor={(item) => item.id}
          refreshing={loading}
          onRefresh={refresh}
          ListEmptyComponent={
            !loading ? (
              <Card style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Nobody saved yet. Head to Compatibility to add your first partner, friend, or crush.
                </Text>
              </Card>
            ) : null
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                navigation.navigate("Compatibility", { screen: "PersonDetail", params: { person: item } })
              }
            >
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
  title: { ...typography.display, color: colors.textPrimary, padding: spacing(6), paddingBottom: spacing(2) },
  list: { padding: spacing(6), paddingTop: spacing(2), gap: spacing(3) },
  emptyCard: { alignItems: "center" },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: "center" },
  personCard: { marginBottom: spacing(3) },
  personName: { ...typography.subtitle, color: colors.textPrimary },
  personMeta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
});
