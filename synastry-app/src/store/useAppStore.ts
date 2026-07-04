import { create } from "zustand";
import type { NatalChart } from "@/types/astrology";

interface AppState {
  userId: string | null;
  hasOnboarded: boolean;
  isPro: boolean;
  myChart: NatalChart | null;
  setUserId: (id: string | null) => void;
  setHasOnboarded: (value: boolean) => void;
  setIsPro: (value: boolean) => void;
  setMyChart: (chart: NatalChart | null) => void;
  reset: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  userId: null,
  hasOnboarded: false,
  isPro: false,
  myChart: null,
  setUserId: (id) => set({ userId: id }),
  setHasOnboarded: (value) => set({ hasOnboarded: value }),
  setIsPro: (value) => set({ isPro: value }),
  setMyChart: (chart) => set({ myChart: chart, hasOnboarded: chart !== null }),
  reset: () => set({ userId: null, hasOnboarded: false, isPro: false, myChart: null }),
}));
