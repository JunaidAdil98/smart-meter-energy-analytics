// POST /daily
// No body required. Returns (and caches) today's personalized reading for
// the calling user: "basic" horoscope depth on the free tier, "full" real
// transit-vs-natal-aspect depth for subscribers.
import { handleOptions, jsonResponse } from "../_shared/cors.ts";
import { getUserId, supabaseForRequest } from "../_shared/supabaseClient.ts";
import { getEntitlement } from "../_shared/entitlements.ts";
import { getOrCreateDailyReading } from "../_shared/dailyReading.ts";

Deno.serve(async (req) => {
  const preflight = handleOptions(req);
  if (preflight) return preflight;

  try {
    const userId = await getUserId(req);
    const supabase = supabaseForRequest(req);

    const { data: profile, error } = await supabase.from("profiles").select("chart").eq("id", userId).single();
    if (error || !profile?.chart) {
      return jsonResponse({ error: "Complete your chart first" }, 400);
    }

    const entitlement = await getEntitlement(supabase, userId);
    const result = await getOrCreateDailyReading(supabase, userId, profile.chart, entitlement.isPro);

    return jsonResponse(result);
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse({ error: message }, 500);
  }
});
