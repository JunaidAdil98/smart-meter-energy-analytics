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

export type ZodiacSign =
  | "Aries"
  | "Taurus"
  | "Gemini"
  | "Cancer"
  | "Leo"
  | "Virgo"
  | "Libra"
  | "Scorpio"
  | "Sagittarius"
  | "Capricorn"
  | "Aquarius"
  | "Pisces";

export interface PlanetPlacement {
  planet: PlanetName;
  longitude: number;
  sign: ZodiacSign;
  degreeInSign: number;
  retrograde: boolean;
  house: number | null;
}

export interface ChartAngles {
  ascendant: number | null;
  midheaven: number | null;
  ascendantSign: ZodiacSign | null;
}

export type AspectType = "conjunction" | "sextile" | "square" | "trine" | "opposition";

export interface Aspect {
  planetA: PlanetName;
  planetB: PlanetName;
  type: AspectType;
  orb: number;
  exactAngle: number;
  nature: "harmonious" | "tense" | "neutral";
}

export interface ReadingSection {
  title: string;
  body: string;
}

export interface NatalChart {
  planets: PlanetPlacement[];
  angles: ChartAngles;
  aspects: Aspect[];
  hasAccurateTime: boolean;
  reading: ReadingSection[];
  generatedAt: string;
}

export interface SynastryReading {
  headline: string;
  love: string;
  communication: string;
  friction: string;
  advice: string;
}

export interface SynastryResult {
  person: { name: string; relationship_label: string | null };
  score: number;
  aspects: Aspect[];
  reading: SynastryReading;
  cached: boolean;
}

export interface DailyReading {
  headline: string;
  body: string;
  focusArea: "love" | "work" | "energy" | "reflection";
}

export interface DailyResult {
  reading: DailyReading;
  tier: "basic" | "full";
  cached: boolean;
}

export interface BirthDetails {
  birthDate: string; // ISO yyyy-mm-dd
  birthTime: string | null; // "HH:mm" or null if unknown
  birthCity: string;
  birthLat: number;
  birthLng: number;
  birthTz: string;
}

export interface PersonProfile extends BirthDetails {
  id: string;
  name: string;
  relationshipLabel: string | null;
  chart: NatalChart | null;
  createdAt: string;
}
