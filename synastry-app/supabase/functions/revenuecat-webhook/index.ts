// POST /revenuecat-webhook
// Configured as this project's RevenueCat "Webhook" integration URL, with an
// Authorization header set to REVENUECAT_WEBHOOK_SECRET (RevenueCat dashboard
// > Integrations > Webhooks > "Authorization header value").
//
// The app configures Purchases with appUserID = the Supabase auth user id
// (see src/lib/revenuecat.ts), so `event.app_user_id` here already IS our
// `subscribers.user_id` — no separate id-mapping table needed.
import { jsonResponse } from "../_shared/cors.ts";
import { supabaseServiceRole } from "../_shared/supabaseClient.ts";

const PRO_ENTITLEMENT_ID = "pro";

const ACTIVE_EVENT_TYPES = new Set([
  "INITIAL_PURCHASE",
  "RENEWAL",
  "PRODUCT_CHANGE",
  "UNCANCELLATION",
  "NON_RENEWING_PURCHASE",
]);
const INACTIVE_EVENT_TYPES = new Set(["CANCELLATION", "EXPIRATION", "BILLING_ISSUE"]);

interface RevenueCatEvent {
  type: string;
  app_user_id: string;
  product_id?: string;
  entitlement_ids?: string[];
  expiration_at_ms?: number | null;
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET");
  const authHeader = req.headers.get("Authorization");
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }

  try {
    const payload = await req.json();
    const event: RevenueCatEvent = payload.event;
    if (!event?.app_user_id || !event?.type) {
      return jsonResponse({ error: "Malformed event" }, 400);
    }

    // Ignore events for entitlements other than "pro" (e.g. a future add-on).
    if (event.entitlement_ids && event.entitlement_ids.length > 0 && !event.entitlement_ids.includes(PRO_ENTITLEMENT_ID)) {
      return jsonResponse({ ok: true, ignored: true });
    }

    const supabase = supabaseServiceRole();

    if (ACTIVE_EVENT_TYPES.has(event.type)) {
      const { error } = await supabase.from("subscribers").upsert({
        user_id: event.app_user_id,
        revenuecat_app_user_id: event.app_user_id,
        is_pro: true,
        product_id: event.product_id ?? null,
        expires_at: event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null,
      });
      if (error) throw error;
    } else if (INACTIVE_EVENT_TYPES.has(event.type)) {
      const { error } = await supabase.from("subscribers").upsert({
        user_id: event.app_user_id,
        revenuecat_app_user_id: event.app_user_id,
        is_pro: false,
        product_id: event.product_id ?? null,
        expires_at: event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null,
      });
      if (error) throw error;
    }
    // Other event types (TRANSFER, TEST, etc.) are acknowledged but ignored.

    return jsonResponse({ ok: true });
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return jsonResponse({ error: message }, 500);
  }
});
