// POST /synastry
// body: either { personId } to re-run for an already-saved person, or
// { savePerson: true, name, relationshipLabel?, birthDate, birthTime, birthCity, birthLat, birthLng, birthTz }
// to add + save a new person and immediately compute compatibility.
//
// Free-tier and "saved people" limits are enforced here, server-side, against
// the `subscribers` table (kept accurate by the RevenueCat webhook) — the
// client's idea of its own entitlement is never trusted.
import { computeChart, type ComputedChart } from "../_shared/ephemeris.ts";
import { computeSynastryAspects, scoreCompatibility } from "../_shared/aspects.ts";
import { writeSynastryReading } from "../_shared/ai.ts";
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { getUserId, supabaseForRequest } from "../_shared/supabaseClient.ts";
import { assertCanRunCompatibilityCheck, assertCanSavePerson, FreeTierLimitError } from "../_shared/entitlements.ts";

interface NewPersonBody {
  savePerson: true;
  name: string;
  relationshipLabel?: string;
  birthDate: string;
  birthTime: string | null;
  birthCity: string;
  birthLat: number;
  birthLng: number;
  birthTz: string;
}

interface ExistingPersonBody {
  personId: string;
}

type SynastryRequestBody = NewPersonBody | ExistingPersonBody;

Deno.serve(async (req) => {
  const preflight = handleOptions(req);
  if (preflight) return preflight;

  try {
    const userId = await getUserId(req);
    const supabase = supabaseForRequest(req);
    const body: SynastryRequestBody = await req.json();

    // 1. Resolve (and possibly save) the "other person", enforcing the
    //    saved-people cap for new people on the free tier.
    let personId: string;
    let personChart: ComputedChart;
    let personRow: { name: string; relationship_label: string | null };

    if ("personId" in body) {
      const { data, error } = await supabase.from("people").select("*").eq("id", body.personId).single();
      if (error || !data) return jsonResponse({ error: "Person not found" }, 404);
      personId = data.id;
      personRow = { name: data.name, relationship_label: data.relationship_label };
      personChart = await computeChart({
        date: data.birth_date,
        time: data.birth_time,
        timezone: data.birth_tz,
        latitude: data.birth_lat,
        longitude: data.birth_lng,
      });
    } else {
      if (!body.name || !body.birthDate || !body.birthCity || !body.birthTz) {
        return jsonResponse({ error: "Missing required person details" }, 400);
      }
      await assertCanSavePerson(supabase, userId);

      personChart = await computeChart({
        date: body.birthDate,
        time: body.birthTime,
        timezone: body.birthTz,
        latitude: body.birthLat,
        longitude: body.birthLng,
      });

      const { data: inserted, error: insertError } = await supabase
        .from("people")
        .insert({
          user_id: userId,
          name: body.name,
          relationship_label: body.relationshipLabel ?? null,
          birth_date: body.birthDate,
          birth_time: body.birthTime,
          birth_time_known: body.birthTime !== null,
          birth_city: body.birthCity,
          birth_lat: body.birthLat,
          birth_lng: body.birthLng,
          birth_tz: body.birthTz,
          chart: personChart,
          chart_computed_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (insertError || !inserted) throw insertError ?? new Error("Failed to save person");
      personId = inserted.id;
      personRow = { name: inserted.name, relationship_label: inserted.relationship_label };
    }

    // 2. Check whether an existing report already covers this pair before
    //    burning a free-tier credit on a re-fetch.
    const { data: existingReport } = await supabase
      .from("synastry_reports")
      .select("*")
      .eq("user_id", userId)
      .eq("person_id", personId)
      .maybeSingle();

    if (existingReport) {
      return jsonResponse({
        person: personRow,
        score: existingReport.score,
        aspects: existingReport.aspects,
        reading: existingReport.reading,
        cached: true,
      });
    }

    await assertCanRunCompatibilityCheck(supabase, userId);

    // 3. Load the user's own chart (must exist — onboarding requires it).
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("chart")
      .eq("id", userId)
      .single();
    if (profileError || !profile?.chart) {
      return jsonResponse({ error: "Complete your own chart first" }, 400);
    }
    const userPlanets = profile.chart.planets;

    // 4. Real math: cross-chart aspects + deterministic score.
    const aspects = computeSynastryAspects(userPlanets, personChart.planets);
    const score = scoreCompatibility(aspects);

    const summaryForAi = {
      personName: personRow.name,
      score,
      userSun: profile.chart.angles?.ascendantSign,
      aspects: aspects
        .map((a) => ({ ...a, orb: Math.round(a.orb * 10) / 10 }))
        .sort((a, b) => a.orb - b.orb)
        .slice(0, 25), // keep the prompt focused on the tightest/most relevant aspects
    };
    const reading = await writeSynastryReading(summaryForAi);

    const { error: reportError } = await supabase.from("synastry_reports").insert({
      user_id: userId,
      person_id: personId,
      score,
      aspects,
      reading,
    });
    if (reportError) throw reportError;

    return jsonResponse({ person: personRow, score, aspects, reading, cached: false });
  } catch (err) {
    if (err instanceof FreeTierLimitError) {
      return jsonResponse({ error: err.message, code: "FREE_TIER_LIMIT" }, 402);
    }
    console.error(err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse({ error: message }, 500);
  }
});
