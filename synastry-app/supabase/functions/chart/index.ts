// POST /chart
// body: { birthDate, birthTime|null, birthCity, birthLat, birthLng, birthTz, displayName? }
// Computes the caller's own natal chart (real ephemeris math), stores it on
// their profile, and returns it along with a freshly written AI personality
// reading. Idempotent-ish: always recomputes on call (birth data rarely
// changes, and a user may edit it), but the reading is regenerated too since
// it's cheap and keeps things in sync.
import { computeChart } from "../_shared/ephemeris.ts";
import { computeNatalAspects } from "../_shared/aspects.ts";
import { writePersonalityReading } from "../_shared/ai.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { getUserId, supabaseForRequest } from "../_shared/supabaseClient.ts";

interface ChartRequestBody {
  displayName?: string;
  birthDate: string;
  birthTime: string | null;
  birthCity: string;
  birthLat: number;
  birthLng: number;
  birthTz: string;
}

Deno.serve(async (req) => {
  const preflight = handleOptions(req);
  if (preflight) return preflight;

  try {
    const userId = await getUserId(req);
    const supabase = supabaseForRequest(req);
    const body: ChartRequestBody = await req.json();

    if (!body.birthDate || !body.birthCity || typeof body.birthLat !== "number" || typeof body.birthLng !== "number" || !body.birthTz) {
      return jsonResponse({ error: "Missing required birth details" }, 400);
    }

    const computed = await computeChart({
      date: body.birthDate,
      time: body.birthTime,
      timezone: body.birthTz,
      latitude: body.birthLat,
      longitude: body.birthLng,
    });

    const sun = computed.planets.find((p) => p.planet === "Sun")!;
    const moon = computed.planets.find((p) => p.planet === "Moon")!;
    const aspects = computeNatalAspects(computed.planets);

    const summaryForAi = {
      sunSign: sun.sign,
      moonSign: moon.sign,
      risingSign: computed.angles.ascendantSign,
      hasAccurateTime: computed.hasAccurateTime,
      planets: computed.planets.map((p) => ({
        planet: p.planet,
        sign: p.sign,
        degreeInSign: Math.round(p.degreeInSign * 10) / 10,
        house: p.house,
        retrograde: p.retrograde,
      })),
      aspects: aspects.map((a) => ({ ...a, orb: Math.round(a.orb * 10) / 10 })),
    };

    const sections = await writePersonalityReading(summaryForAi);

    const chartPayload = {
      planets: computed.planets,
      angles: computed.angles,
      aspects,
      hasAccurateTime: computed.hasAccurateTime,
      reading: sections,
      generatedAt: new Date().toISOString(),
    };

    const { error: upsertError } = await supabase.from("profiles").upsert({
      id: userId,
      display_name: body.displayName ?? null,
      birth_date: body.birthDate,
      birth_time: body.birthTime,
      birth_time_known: body.birthTime !== null,
      birth_city: body.birthCity,
      birth_lat: body.birthLat,
      birth_lng: body.birthLng,
      birth_tz: body.birthTz,
      chart: chartPayload,
      chart_computed_at: new Date().toISOString(),
    });
    if (upsertError) throw upsertError;

    return jsonResponse({ chart: chartPayload });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse({ error: message }, 500);
  }
});
