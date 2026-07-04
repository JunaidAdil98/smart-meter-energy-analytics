import { SupabaseClient } from "npm:@supabase/supabase-js@2.45.4";

export const FREE_COMPATIBILITY_CHECKS = 1;
export const FREE_SAVED_PEOPLE = 1;

export interface Entitlement {
  isPro: boolean;
  expiresAt: string | null;
}

/** Reads the server-side source of truth populated by the RevenueCat webhook — never trusts the client. */
export async function getEntitlement(supabase: SupabaseClient, userId: string): Promise<Entitlement> {
  const { data, error } = await supabase
    .from("subscribers")
    .select("is_pro, expires_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return { isPro: false, expiresAt: null };

  const notExpired = !data.expires_at || new Date(data.expires_at) > new Date();
  return { isPro: Boolean(data.is_pro) && notExpired, expiresAt: data.expires_at };
}

export class FreeTierLimitError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export async function assertCanRunCompatibilityCheck(supabase: SupabaseClient, userId: string): Promise<Entitlement> {
  const entitlement = await getEntitlement(supabase, userId);
  if (entitlement.isPro) return entitlement;

  const { count, error } = await supabase
    .from("synastry_reports")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (error) throw error;

  if ((count ?? 0) >= FREE_COMPATIBILITY_CHECKS) {
    throw new FreeTierLimitError(
      "You've used your free compatibility check. Upgrade to Synastry Plus for unlimited compatibility readings.",
    );
  }
  return entitlement;
}

export async function assertCanSavePerson(supabase: SupabaseClient, userId: string): Promise<Entitlement> {
  const entitlement = await getEntitlement(supabase, userId);
  if (entitlement.isPro) return entitlement;

  const { count, error } = await supabase
    .from("people")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (error) throw error;

  if ((count ?? 0) >= FREE_SAVED_PEOPLE) {
    throw new FreeTierLimitError(
      "Free plan is limited to 1 saved person. Upgrade to Synastry Plus to build your whole People library.",
    );
  }
  return entitlement;
}
