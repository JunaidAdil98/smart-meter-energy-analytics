import { useEffect, useState } from "react";
import { ensureSession, supabase } from "@/lib/supabase";
import { configurePurchases, getCurrentEntitlement } from "@/lib/revenuecat";
import { useAppStore } from "@/store/useAppStore";
import type { NatalChart } from "@/types/astrology";

interface BootstrapResult {
  ready: boolean;
  error: string | null;
}

/**
 * Runs once at app launch: signs the user in (anonymously, if they don't
 * already have a session), configures RevenueCat against that stable id,
 * and hydrates the store with any existing chart + entitlement so the app
 * can route straight past onboarding on repeat opens.
 */
export function useBootstrap(): BootstrapResult {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setUserId = useAppStore((s) => s.setUserId);
  const setMyChart = useAppStore((s) => s.setMyChart);
  const setIsPro = useAppStore((s) => s.setIsPro);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const session = await ensureSession();
        if (!session) throw new Error("Could not start a session");
        if (cancelled) return;
        setUserId(session.user.id);
        configurePurchases(session.user.id);

        const [{ data: profile }, isPro] = await Promise.all([
          supabase.from("profiles").select("chart").eq("id", session.user.id).maybeSingle(),
          getCurrentEntitlement().catch(() => false),
        ]);
        if (cancelled) return;

        if (profile?.chart) setMyChart(profile.chart as NatalChart);
        setIsPro(isPro);
        setReady(true);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Something went wrong starting Synastry.");
          setReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [setUserId, setMyChart, setIsPro]);

  return { ready, error };
}
