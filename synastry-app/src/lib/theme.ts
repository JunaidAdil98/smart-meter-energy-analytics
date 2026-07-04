// Mystical-but-modern: deep night palette, one warm accent, no gradients-for-
// the-sake-of-gradients, generous spacing. Dark-first (astrology apps live
// at night); a light variant would just be an inverted neutral scale.
export const colors = {
  bg: "#0F0A1E",
  bgElevated: "#1A1230",
  bgCard: "#221A3B",
  border: "rgba(255,255,255,0.08)",
  textPrimary: "#F5F1FF",
  textSecondary: "#B3A6D9",
  textMuted: "#786C9C",
  accent: "#8B5CF6",
  accentSoft: "rgba(139,92,246,0.16)",
  gold: "#E8B94C",
  rose: "#E8749C",
  success: "#4ADE80",
  warning: "#F59E0B",
  danger: "#F87171",
} as const;

export const spacing = (n: number) => n * 4;

export const radii = {
  sm: 8,
  md: 14,
  lg: 22,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 30, fontWeight: "700" as const, letterSpacing: 0.2 },
  title: { fontSize: 22, fontWeight: "700" as const },
  subtitle: { fontSize: 17, fontWeight: "600" as const },
  body: { fontSize: 15, fontWeight: "400" as const, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: "500" as const },
  label: { fontSize: 12, fontWeight: "600" as const, letterSpacing: 0.8 },
};

export const PLANET_GLYPHS: Record<string, string> = {
  Sun: "☉",
  Moon: "☽",
  Mercury: "☿",
  Venus: "♀",
  Mars: "♂",
  Jupiter: "♃",
  Saturn: "♄",
  Uranus: "♅",
  Neptune: "♆",
  Pluto: "♇",
};

export const SIGN_GLYPHS: Record<string, string> = {
  Aries: "♈",
  Taurus: "♉",
  Gemini: "♊",
  Cancer: "♋",
  Leo: "♌",
  Virgo: "♍",
  Libra: "♎",
  Scorpio: "♏",
  Sagittarius: "♐",
  Capricorn: "♑",
  Aquarius: "♒",
  Pisces: "♓",
};

export const SIGN_COLORS: Record<string, string> = {
  Aries: "#F87171",
  Taurus: "#4ADE80",
  Gemini: "#E8B94C",
  Cancer: "#93C5FD",
  Leo: "#F59E0B",
  Virgo: "#86EFAC",
  Libra: "#E8749C",
  Scorpio: "#8B5CF6",
  Sagittarius: "#FB923C",
  Capricorn: "#A8A29E",
  Aquarius: "#67E8F9",
  Pisces: "#C4B5FD",
};
