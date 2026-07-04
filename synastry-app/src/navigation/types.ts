import type { NavigatorScreenParams } from "@react-navigation/native";
import type { PersonProfile, SynastryResult } from "@/types/astrology";

export type OnboardingStackParamList = {
  Welcome: undefined;
  BirthDetails: undefined;
};

export type CompatibilityStackParamList = {
  CompatibilityHome: undefined;
  AddPerson: undefined;
  SynastryResult: { result: SynastryResult; personId?: string };
  PersonDetail: { person: PersonProfile };
};

export type MainTabParamList = {
  MyChart: undefined;
  Compatibility: NavigatorScreenParams<CompatibilityStackParamList>;
  Daily: undefined;
  People: undefined;
};

export type RootStackParamList = {
  Onboarding: NavigatorScreenParams<OnboardingStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
  Paywall: { reason?: string } | undefined;
};
