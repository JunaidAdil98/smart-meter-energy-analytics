import type { SupabaseClient } from "npm:@supabase/supabase-js@2.45.4";
import { computeTransits, type PlanetPlacement } from "./ephemeris.ts";
import { computeSynastryAspects } from "./aspects.ts";
import { writeDailyReading, type DailyReading } from "./ai.ts";

/** Only the fields of a stored chart this module actually needs. */
export interface NatalChartLike {
  planets: PlanetPlacement[];
}

export function todayUtcDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Builds (or returns the cached) daily reading for one user for today.
 * `isPro` decides basic-horoscope vs full-transit depth; both branches use
 * real computed positions, the difference is how much of that data — and
 * how much aspect detail — is handed to the writing model.
 */
export async function getOrCreateDailyReading(
  supabase: SupabaseClient,
  userId: string,
  chart: NatalChartLike,
  isPro: boolean,
): Promise<{ reading: DailyReading; tier: "basic" | "full"; cached: boolean }> {
  const today = todayUtcDateString();

  const { data: existing } = await supabase
    .from("daily_readings")
    .select("*")
    .eq("user_id", userId)
    .eq("reading_date", today)
    .maybeSingle();
  if (existing) {
    return { reading: existing.content as DailyReading, tier: existing.tier, cached: true };
  }

  const tier: "basic" | "full" = isPro ? "full" : "basic";
  const transits = await computeTransits(new Date());
  const sun = chart.planets.find((p) => p.planet === "Sun")!;
  const transitMoon = transits.find((p) => p.planet === "Moon")!;

  let summary: unknown;
  if (tier === "full") {
    const transitAspects = computeSynastryAspects(transits, chart.planets)
      .sort((a, b) => a.orb - b.orb)
      .slice(0, 15);
    summary = {
      natalSun: sun.sign,
      transitingAspects: transitAspects.map((a) => ({ ...a, orb: Math.round(a.orb * 10) / 10 })),
    };
  } else {
    summary = { sunSign: sun.sign, moonSignToday: transitMoon.sign };
  }

  const reading = await writeDailyReading(summary, tier === "full");

  const { error } = await supabase.from("daily_readings").insert({
    user_id: userId,
    reading_date: today,
    tier,
    content: reading,
  });
  if (error && (error as { code?: string }).code !== "23505") {
    // 23505 = unique_violation: a concurrent request already inserted today's row, safe to ignore.
    throw error;
  }

  return { reading, tier, cached: false };
}
