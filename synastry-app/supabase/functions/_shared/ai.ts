// Thin wrapper around the Anthropic Messages API. The model is only ever
// given already-computed chart/aspect data and asked to write prose — it
// never calculates a planetary position itself.
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
const ANTHROPIC_MODEL = Deno.env.get("ANTHROPIC_MODEL") ?? "claude-sonnet-5";
const ANTHROPIC_VERSION = "2023-06-01";

export interface ReadingSection {
  title: string;
  body: string;
}

const ENTERTAINMENT_DISCLAIMER =
  "Frame everything as reflective, for-entertainment astrology writing — warm and specific, never deterministic, never medical/legal/financial advice.";

async function callClaude(system: string, userContent: string, maxTokens: number): Promise<string> {
  if (!ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not configured on this Edge Function");
  }
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: userContent }],
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API error ${res.status}: ${text}`);
  }
  const data = await res.json();
  const block = data.content?.find((c: { type: string }) => c.type === "text");
  return block?.text ?? "";
}

function extractJson<T>(raw: string): T {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Model did not return JSON");
  return JSON.parse(match[0]) as T;
}

export async function writePersonalityReading(chartSummary: unknown): Promise<ReadingSection[]> {
  const system =
    `You are Synastry's resident astrologer-writer. You are given a JSON object describing a real, ` +
    `already-computed natal chart (signs, degrees, houses, aspects — all math is done, do not alter or recompute it). ` +
    `Write a personality reading grounded ONLY in the data given. ${ENTERTAINMENT_DISCLAIMER} ` +
    `Respond with ONLY minified JSON of the shape ` +
    `{"sections":[{"title":string,"body":string}, ...]} with exactly these titles, in order: ` +
    `"Sun, Moon & Rising", "How You Love", "How You Communicate", "Your Growth Edge". ` +
    `Each body is 2-4 short sentences, second person ("you"), specific to the placements provided, no generic filler.`;
  const result = await callClaude(system, JSON.stringify(chartSummary), 1200);
  return extractJson<{ sections: ReadingSection[] }>(result).sections;
}

export interface SynastryReading {
  headline: string;
  love: string;
  communication: string;
  friction: string;
  advice: string;
}

export async function writeSynastryReading(synastrySummary: unknown): Promise<SynastryReading> {
  const system =
    `You are Synastry's resident astrologer-writer. You are given a JSON object with two real, already-computed ` +
    `birth charts, a numeric compatibility score, and the specific cross-chart aspects between them (all math is done — ` +
    `do not alter or recompute it, and do not invent placements or aspects not listed). Write a compatibility reading ` +
    `grounded ONLY in the data given, referencing specific planets/signs/aspects by name. ${ENTERTAINMENT_DISCLAIMER} ` +
    `Respond with ONLY minified JSON: {"headline":string (one punchy line), "love":string, "communication":string, ` +
    `"friction":string, "advice":string}. Each field 2-4 sentences except headline.`;
  const result = await callClaude(system, JSON.stringify(synastrySummary), 1200);
  return extractJson<SynastryReading>(result);
}

export interface DailyReading {
  headline: string;
  body: string;
  focusArea: string;
}

export async function writeDailyReading(dailySummary: unknown, detailed: boolean): Promise<DailyReading> {
  const system = detailed
    ? `You are Synastry's resident astrologer-writer. You are given a JSON object with a user's real natal chart and ` +
      `today's real planetary transits, including which transiting planets are aspecting which natal planets (all math ` +
      `is done — do not alter it or invent aspects not listed). Write today's personalized reading grounded ONLY in the ` +
      `data given. ${ENTERTAINMENT_DISCLAIMER} Respond with ONLY minified JSON: {"headline":string, "body":string (4-6 ` +
      `sentences, specific to the actual transiting aspects listed), "focusArea":string (one of "love","work","energy","reflection")}.`
    : `You are Synastry's resident astrologer-writer. You are given a JSON object with only the user's Sun sign and ` +
      `today's Moon sign (a basic daily horoscope, no full transit chart). Write a short, upbeat daily reading. ` +
      `${ENTERTAINMENT_DISCLAIMER} Respond with ONLY minified JSON: {"headline":string, "body":string (2-3 sentences), ` +
      `"focusArea":string (one of "love","work","energy","reflection")}.`;
  const result = await callClaude(system, JSON.stringify(dailySummary), 600);
  return extractJson<DailyReading>(result);
}
