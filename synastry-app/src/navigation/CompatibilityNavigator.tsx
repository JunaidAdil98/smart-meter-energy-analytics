import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { colors } from "@/lib/theme";
import { CompatibilityHomeScreen } from "@/screens/CompatibilityHomeScreen";
import { AddPersonScreen } from "@/screens/AddPersonScreen";
import { SynastryResultScreen } from "@/screens/SynastryResultScreen";
import { PersonDetailScreen } from "@/screens/PersonDetailScreen";
import type { CompatibilityStackParamList } from "./types";

const Stack = createNativeStackNavigator<CompatibilityStackParamList>();

export function CompatibilityNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.textPrimary,
        headerShadowVisible: false,
        headerTitle: "",
      }}
    >
      <Stack.Screen name="CompatibilityHome" component={CompatibilityHomeScreen} options={{ headerShown: false }} />
      <Stack.Screen name="AddPerson" component={AddPersonScreen} options={{ title: "" }} />
      <Stack.Screen name="SynastryResult" component={SynastryResultScreen} options={{ title: "" }} />
      <Stack.Screen name="PersonDetail" component={PersonDetailScreen} options={{ title: "" }} />
    </Stack.Navigator>
  );
}
