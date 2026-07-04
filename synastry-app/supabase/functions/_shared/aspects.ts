import type { PlanetName, PlanetPlacement } from "./ephemeris.ts";

export type AspectType = "conjunction" | "sextile" | "square" | "trine" | "opposition";

export const ASPECT_DEFS: { type: AspectType; angle: number; orb: number; nature: "harmonious" | "tense" | "neutral" }[] = [
  { type: "conjunction", angle: 0, orb: 8, nature: "neutral" },
  { type: "sextile", angle: 60, orb: 4, nature: "harmonious" },
  { type: "square", angle: 90, orb: 6, nature: "tense" },
  { type: "trine", angle: 120, orb: 6, nature: "harmonious" },
  { type: "opposition", angle: 180, orb: 8, nature: "tense" },
];

// Sun and Moon get wider orbs — standard practice, they're the "lights".
const WIDE_ORB_PLANETS: PlanetName[] = ["Sun", "Moon"];
const WIDE_ORB_BONUS = 2;

export interface Aspect {
  planetA: PlanetName;
  planetB: PlanetName;
  type: AspectType;
  /** Signed difference from the exact angle, in degrees. */
  orb: number;
  exactAngle: number;
  nature: "harmonious" | "tense" | "neutral";
}

function angularDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function orbFor(def: (typeof ASPECT_DEFS)[number], planetA: PlanetName, planetB: PlanetName): number {
  const bonus = WIDE_ORB_PLANETS.includes(planetA) || WIDE_ORB_PLANETS.includes(planetB) ? WIDE_ORB_BONUS : 0;
  return def.orb + bonus;
}

/** Aspects within a single chart (planet-to-planet, no duplicate pairs). */
export function computeNatalAspects(planets: PlanetPlacement[]): Aspect[] {
  const aspects: Aspect[] = [];
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i];
      const b = planets[j];
      const found = findAspect(a, b);
      if (found) aspects.push(found);
    }
  }
  return aspects;
}

/** Cross-chart (synastry) aspects: every planet in A against every planet in B. */
export function computeSynastryAspects(planetsA: PlanetPlacement[], planetsB: PlanetPlacement[]): Aspect[] {
  const aspects: Aspect[] = [];
  for (const a of planetsA) {
    for (const b of planetsB) {
      const found = findAspect(a, b);
      if (found) aspects.push(found);
    }
  }
  return aspects;
}

function findAspect(a: PlanetPlacement, b: PlanetPlacement): Aspect | null {
  const distance = angularDistance(a.longitude, b.longitude);
  let best: Aspect | null = null;
  let bestOrbUsed = Infinity;
  for (const def of ASPECT_DEFS) {
    const maxOrb = orbFor(def, a.planet, b.planet);
    const orb = Math.abs(distance - def.angle);
    if (orb <= maxOrb && orb < bestOrbUsed) {
      bestOrbUsed = orb;
      best = {
        planetA: a.planet,
        planetB: b.planet,
        type: def.type,
        orb,
        exactAngle: def.angle,
        nature: def.nature,
      };
    }
  }
  return best;
}

/**
 * Cheap 0-100 compatibility score, purely arithmetic (no AI involved):
 * harmonious aspects between "personal" planets score up, tense ones score
 * down, weighted by tightness of orb. This is a deterministic number the AI
 * reading references but does not invent.
 */
export function scoreCompatibility(aspects: Aspect[]): number {
  const PERSONAL: PlanetName[] = ["Sun", "Moon", "Mercury", "Venus", "Mars"];
  let raw = 50;
  for (const asp of aspects) {
    const weight = PERSONAL.includes(asp.planetA) && PERSONAL.includes(asp.planetB) ? 1.5 : 1;
    const tightness = 1 - asp.orb / 10; // tighter orb = stronger influence
    const magnitude = Math.max(0, tightness) * weight;
    if (asp.nature === "harmonious") raw += magnitude * 3;
    else if (asp.nature === "tense") raw -= magnitude * 2;
    else raw += magnitude * 0.5; // conjunctions are intensity-neutral, mild positive
  }
  return Math.max(5, Math.min(98, Math.round(raw)));
}
