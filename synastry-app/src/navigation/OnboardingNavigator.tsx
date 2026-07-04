import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { WelcomeScreen } from "@/screens/onboarding/WelcomeScreen";
import { BirthDetailsScreen } from "@/screens/onboarding/BirthDetailsScreen";
import type { OnboardingStackParamList } from "./types";

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export function OnboardingNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="BirthDetails" component={BirthDetailsScreen} />
    </Stack.Navigator>
  );
}
