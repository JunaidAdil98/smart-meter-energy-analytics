import { createClient } from "npm:@supabase/supabase-js@2.45.4";

/**
 * Builds a Supabase client scoped to the calling user's JWT (forwarded from
 * the mobile app's Authorization header), so RLS policies apply exactly as
 * they would for a direct client call. Service-role is never used here —
 * free-tier limits and entitlement checks below query as the user, which is
 * both simpler and safer (no accidental service-role bypass of RLS).
 */
export function supabaseForRequest(req: Request) {
  const authHeader = req.headers.get("Authorization") ?? "";
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
}

export async function getUserId(req: Request): Promise<string> {
  const supabase = supabaseForRequest(req);
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new UnauthorizedError();
  }
  return data.user.id;
}

export class UnauthorizedError extends Error {
  constructor() {
    super("Unauthorized");
  }
}

/**
 * Service-role client that bypasses RLS — only for functions invoked by
 * trusted server-side callers (the pg_cron heartbeat, the RevenueCat
 * webhook), never reachable directly by the mobile app.
 */
export function supabaseServiceRole() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}
