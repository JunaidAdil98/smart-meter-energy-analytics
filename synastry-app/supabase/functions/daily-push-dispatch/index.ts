// POST /daily-push-dispatch
// Invoked hourly by the pg_cron job in 0002_scheduled_daily_push.sql (never
// called by the mobile app). For every user whose *local* time — derived
// from their birth_tz, used as a proxy for "home timezone" since we don't
// separately collect current location — currently falls within the morning
// push window, generates (or reuses) today's cached reading and sends an
// Expo push notification.
import { DateTime } from "npm:luxon@3.4.4";
import { getEntitlement } from "../_shared/entitlements.ts";
import { getOrCreateDailyReading, todayUtcDateString } from "../_shared/dailyReading.ts";
import { supabaseServiceRole } from "../_shared/supabaseClient.ts";
import { jsonResponse } from "../_shared/cors.ts";

const MORNING_HOUR = 8; // send around 8am local time
const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

async function sendExpoPush(token: string, title: string, body: string) {
  await fetch(EXPO_PUSH_URL, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify([{ to: token, title, body, sound: "default" }]),
  });
}

Deno.serve(async (req) => {
  const auth = req.headers.get("Authorization") ?? "";
  const expected = `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`;
  if (auth !== expected) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }

  const supabase = supabaseServiceRole();
  const today = todayUtcDateString();

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, chart, birth_tz, expo_push_token")
    .not("expo_push_token", "is", null)
    .not("chart", "is", null);
  if (error) return jsonResponse({ error: error.message }, 500);

  let sent = 0;
  const errors: string[] = [];

  for (const profile of profiles ?? []) {
    try {
      const localHour = DateTime.now().setZone(profile.birth_tz).hour;
      if (localHour !== MORNING_HOUR) continue;

      const { data: alreadySent } = await supabase
        .from("daily_readings")
        .select("id")
        .eq("user_id", profile.id)
        .eq("reading_date", today)
        .maybeSingle();
      if (alreadySent) continue;

      const entitlement = await getEntitlement(supabase, profile.id);
      const { reading } = await getOrCreateDailyReading(supabase, profile.id, profile.chart, entitlement.isPro);
      await sendExpoPush(profile.expo_push_token, reading.headline, reading.body);
      sent++;
    } catch (err) {
      errors.push(`${profile.id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return jsonResponse({ sent, checked: profiles?.length ?? 0, errors });
});
