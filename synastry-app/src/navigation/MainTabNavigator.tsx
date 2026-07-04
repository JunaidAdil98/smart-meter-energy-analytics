import { Text } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { colors } from "@/lib/theme";
import { MyChartScreen } from "@/screens/MyChartScreen";
import { DailyScreen } from "@/screens/DailyScreen";
import { PeopleScreen } from "@/screens/PeopleScreen";
import { CompatibilityNavigator } from "./CompatibilityNavigator";
import type { MainTabParamList } from "./types";

const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_ICONS: Record<keyof MainTabParamList, string> = {
  MyChart: "✦",
  Compatibility: "♡",
  Daily: "☉",
  People: "☺",
};

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.bgElevated, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ color, size }) => <Text style={{ color, fontSize: size }}>{TAB_ICONS[route.name]}</Text>,
      })}
    >
      <Tab.Screen name="MyChart" component={MyChartScreen} options={{ title: "My Chart" }} />
      <Tab.Screen name="Compatibility" component={CompatibilityNavigator} options={{ title: "Compatibility" }} />
      <Tab.Screen name="Daily" component={DailyScreen} options={{ title: "Daily" }} />
      <Tab.Screen name="People" component={PeopleScreen} options={{ title: "People" }} />
    </Tab.Navigator>
  );
}
