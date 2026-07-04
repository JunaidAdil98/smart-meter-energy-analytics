import { supabase } from "./supabase";
import type { BirthDetails, DailyResult, NatalChart, SynastryResult } from "@/types/astrology";

class ApiError extends Error {
  code?: string;
  status: number;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function callFunction<T>(name: string, body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body: body as Record<string, unknown> });
  if (error) {
    // supabase-js surfaces non-2xx responses as a generic FunctionsHttpError;
    // the actual JSON body (with our {error, code}) is on error.context.
    let message = error.message;
    let code: string | undefined;
    try {
      const context = (error as unknown as { context?: Response }).context;
      if (context) {
        const parsed = await context.clone().json();
        message = parsed.error ?? message;
        code = parsed.code;
      }
    } catch {
      // fall through with the generic message
    }
    throw new ApiError(message, 500, code);
  }
  return data as T;
}

export async function computeMyChart(
  birth: BirthDetails & { displayName?: string },
): Promise<{ chart: NatalChart }> {
  return callFunction("chart", birth);
}

export async function runSynastryForNewPerson(
  person: BirthDetails & { name: string; relationshipLabel?: string },
): Promise<SynastryResult> {
  return callFunction("synastry", { ...person, savePerson: true });
}

export async function runSynastryForSavedPerson(personId: string): Promise<SynastryResult> {
  return callFunction("synastry", { personId });
}

export async function fetchDailyReading(): Promise<DailyResult> {
  return callFunction("daily", {});
}

export { ApiError };
