// Real astronomical calculations for birth-chart positions.
//
// Uses `astronomy-engine` (Don Cross / Astronomy Engine) — a pure TypeScript
// port of VSOP87/ELP2000-class algorithms, accurate to arcminutes for
// planetary geocentric ecliptic longitudes. This is what actually computes
// the chart; the AI model never sees raw dates, only the finished numbers
// below, and only writes prose about them.
import * as Astronomy from "npm:astronomy-engine@2.1.19";

export type PlanetName =
  | "Sun"
  | "Moon"
  | "Mercury"
  | "Venus"
  | "Mars"
  | "Jupiter"
  | "Saturn"
  | "Uranus"
  | "Neptune"
  | "Pluto";

export const PLANET_ORDER: PlanetName[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

export const ZODIAC_SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;
export type ZodiacSign = (typeof ZODIAC_SIGNS)[number];

export interface PlanetPlacement {
  planet: PlanetName;
  /** Geocentric ecliptic (tropical) longitude, 0-360 degrees. */
  longitude: number;
  sign: ZodiacSign;
  /** Degrees into the sign, 0-30. */
  degreeInSign: number;
  retrograde: boolean;
  /** Whole-sign house, 1-12 (only meaningful when birth time is known). */
  house: number | null;
}

export interface ChartAngles {
  ascendant: number | null;
  midheaven: number | null;
  ascendantSign: ZodiacSign | null;
}

export interface ComputedChart {
  planets: PlanetPlacement[];
  angles: ChartAngles;
  hasAccurateTime: boolean;
  utcInstant: string;
}

export interface BirthInput {
  /** ISO date, e.g. "1994-03-21" */
  date: string;
  /** "HH:mm" 24h local time, or null if unknown. */
  time: string | null;
  /** IANA timezone name, e.g. "America/Chicago" */
  timezone: string;
  latitude: number;
  longitude: number;
}

function signFromLongitude(longitude: number): { sign: ZodiacSign; degreeInSign: number } {
  const normalized = ((longitude % 360) + 360) % 360;
  const index = Math.floor(normalized / 30);
  return { sign: ZODIAC_SIGNS[index], degreeInSign: normalized - index * 30 };
}

/**
 * Converts a local civil birth date/time in a given IANA zone to a UTC Date,
 * correctly accounting for historical DST/offset rules via Luxon (which
 * ships the IANA tz database and works under Deno's npm compat layer).
 */
export async function localBirthToUtc(input: BirthInput): Promise<{ utc: Date; timeIsNoon: boolean }> {
  const { DateTime } = await import("npm:luxon@3.4.4");
  const timeIsNoon = input.time === null;
  const [hour, minute] = (input.time ?? "12:00").split(":").map(Number);
  const [year, month, day] = input.date.split("-").map(Number);

  const dt = DateTime.fromObject(
    { year, month, day, hour, minute, second: 0 },
    { zone: input.timezone },
  );
  if (!dt.isValid) {
    throw new Error(`Invalid birth date/time/timezone: ${dt.invalidReason} ${dt.invalidExplanation ?? ""}`);
  }
  return { utc: dt.toUTC().toJSDate(), timeIsNoon };
}

function eclipticLongitudeOf(planet: PlanetName, time: Astronomy.AstroTime): number {
  if (planet === "Sun") {
    return Astronomy.SunPosition(time).elon;
  }
  const body = planet as Astronomy.Body;
  const vector = Astronomy.GeoVector(body, time, true);
  const ecliptic = Astronomy.Ecliptic(vector);
  return ecliptic.elon;
}

function isRetrograde(planet: PlanetName, time: Astronomy.AstroTime): boolean {
  if (planet === "Sun" || planet === "Moon") return false;
  const dt = 1; // 1 day, enough to catch direction of motion for all outer/inner planets
  const before = eclipticLongitudeOf(planet, time.AddDays(-dt));
  const after = eclipticLongitudeOf(planet, time.AddDays(dt));
  let delta = after - before;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return delta < 0;
}

/**
 * Ascendant & Midheaven via the standard spherical-trigonometry formulas
 * (see e.g. Meeus, "Astronomical Algorithms", or Astrolabe's placidus.c):
 *
 *   RAMC = local sidereal time, in degrees
 *   MC   = atan2( sin(RAMC), cos(RAMC)*cos(e) )
 *   ASC  = atan2( cos(RAMC), -( sin(RAMC)*cos(e) + tan(lat)*sin(e) ) )
 *
 * where `e` is the true obliquity of the ecliptic at the birth instant.
 */
function computeAngles(time: Astronomy.AstroTime, latitude: number, longitude: number): ChartAngles {
  const gastHours = Astronomy.SiderealTime(time); // Greenwich Apparent Sidereal Time, in hours
  const ramcDeg = ((gastHours * 15 + longitude) % 360 + 360) % 360;
  const tilt = Astronomy.e_tilt(time);
  const eRad = (tilt.tobl * Math.PI) / 180;
  const ramcRad = (ramcDeg * Math.PI) / 180;
  const latRad = (latitude * Math.PI) / 180;

  const mcRad = Math.atan2(Math.sin(ramcRad), Math.cos(ramcRad) * Math.cos(eRad));
  let mcDeg = (mcRad * 180) / Math.PI;
  mcDeg = ((mcDeg % 360) + 360) % 360;
  // atan2 above yields the ecliptic longitude of the MC's *opposite* branch
  // when cos(RAMC) is negative; correct to the branch nearest the Sun's
  // seasonal position by ensuring 0<=mcDeg<360 already covers wraparound —
  // the classic fix is adding 180 when RAMC is in the range that flips the House X into IC.
  if (Math.cos(ramcRad) < 0) {
    mcDeg = (mcDeg + 180) % 360;
  }

  const ascRad = Math.atan2(
    Math.cos(ramcRad),
    -(Math.sin(ramcRad) * Math.cos(eRad) + Math.tan(latRad) * Math.sin(eRad)),
  );
  let ascDeg = (ascRad * 180) / Math.PI;
  ascDeg = ((ascDeg % 360) + 360) % 360;
  // The formula above returns a longitude that must lie in the eastern
  // horizon's ecliptic hemisphere; ambiguity of 180 deg is resolved with sin(RAMC).
  if (Math.sin(ramcRad) < 0) {
    ascDeg = (ascDeg + 180) % 360;
  }

  const { sign } = signFromLongitude(ascDeg);
  return { ascendant: ascDeg, midheaven: mcDeg, ascendantSign: sign };
}

function assignWholeSignHouses(planets: PlanetPlacement[], ascendantSign: ZodiacSign | null): void {
  if (!ascendantSign) {
    for (const p of planets) p.house = null;
    return;
  }
  const ascIndex = ZODIAC_SIGNS.indexOf(ascendantSign);
  for (const p of planets) {
    const signIndex = ZODIAC_SIGNS.indexOf(p.sign);
    p.house = ((signIndex - ascIndex + 12) % 12) + 1;
  }
}

export async function computeChart(birth: BirthInput): Promise<ComputedChart> {
  const { utc, timeIsNoon } = await localBirthToUtc(birth);
  const time = Astronomy.MakeTime(utc);

  const planets: PlanetPlacement[] = PLANET_ORDER.map((planet) => {
    const longitude = eclipticLongitudeOf(planet, time);
    const { sign, degreeInSign } = signFromLongitude(longitude);
    return {
      planet,
      longitude,
      sign,
      degreeInSign,
      retrograde: isRetrograde(planet, time),
      house: null,
    };
  });

  const hasAccurateTime = !timeIsNoon;
  const angles: ChartAngles = hasAccurateTime
    ? computeAngles(time, birth.latitude, birth.longitude)
    : { ascendant: null, midheaven: null, ascendantSign: null };

  assignWholeSignHouses(planets, angles.ascendantSign);

  return {
    planets,
    angles,
    hasAccurateTime,
    utcInstant: utc.toISOString(),
  };
}

/** Positions for "right now" (or any instant) at 0,0 geocentric — used for daily transits. */
export async function computeTransits(instant: Date): Promise<PlanetPlacement[]> {
  const time = Astronomy.MakeTime(instant);
  return PLANET_ORDER.map((planet) => {
    const longitude = eclipticLongitudeOf(planet, time);
    const { sign, degreeInSign } = signFromLongitude(longitude);
    return {
      planet,
      longitude,
      sign,
      degreeInSign,
      retrograde: isRetrograde(planet, time),
      house: null,
    };
  });
}
