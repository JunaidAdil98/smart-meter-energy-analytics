import Svg, { Circle, Line, Text as SvgText } from "react-native-svg";
import { colors, PLANET_GLYPHS, SIGN_COLORS, SIGN_GLYPHS } from "@/lib/theme";
import type { ChartAngles, PlanetPlacement } from "@/types/astrology";

interface Props {
  planets: PlanetPlacement[];
  angles: ChartAngles;
  size?: number;
}

const ZODIAC_ORDER = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

// Astrological wheels read counter-clockwise from the Ascendant (0 Aries at
// the 9 o'clock point when there's no known rising sign to anchor on).
function toXY(longitudeDeg: number, radius: number, center: number, rotationOffset: number) {
  const angle = ((180 - longitudeDeg + rotationOffset) * Math.PI) / 180;
  return { x: center + radius * Math.cos(angle), y: center - radius * Math.sin(angle) };
}

export function ChartWheel({ planets, angles, size = 300 }: Props) {
  const center = size / 2;
  const outerRadius = size / 2 - 8;
  const signRingRadius = outerRadius - 22;
  const planetRadius = signRingRadius - 34;
  const rotationOffset = angles.ascendant ?? 0;

  return (
    <Svg width={size} height={size}>
      <Circle cx={center} cy={center} r={outerRadius} stroke={colors.border} strokeWidth={1} fill={colors.bgElevated} />
      <Circle cx={center} cy={center} r={signRingRadius} stroke={colors.border} strokeWidth={1} fill="none" />

      {ZODIAC_ORDER.map((sign, i) => {
        const startDeg = i * 30;
        const { x: lineX, y: lineY } = toXY(startDeg, outerRadius, center, rotationOffset);
        const midPoint = toXY(startDeg + 15, signRingRadius + 12, center, rotationOffset);
        return (
          <SvgText
            key={sign}
            x={midPoint.x}
            y={midPoint.y}
            fontSize={14}
            fill={SIGN_COLORS[sign]}
            textAnchor="middle"
            alignmentBaseline="middle"
          >
            {SIGN_GLYPHS[sign]}
          </SvgText>
        );
      }).concat(
        ZODIAC_ORDER.map((sign, i) => {
          const startDeg = i * 30;
          const inner = toXY(startDeg, planetRadius - 10, center, rotationOffset);
          const outer = toXY(startDeg, signRingRadius, center, rotationOffset);
          return (
            <Line
              key={`spoke-${sign}`}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={colors.border}
              strokeWidth={1}
            />
          );
        }),
      )}

      {planets.map((p) => {
        const { x, y } = toXY(p.longitude, planetRadius, center, rotationOffset);
        return (
          <SvgText
            key={p.planet}
            x={x}
            y={y}
            fontSize={16}
            fill={colors.textPrimary}
            textAnchor="middle"
            alignmentBaseline="middle"
          >
            {PLANET_GLYPHS[p.planet]}
          </SvgText>
        );
      })}

      {angles.ascendant !== null && (
        <SvgText x={center - outerRadius + 2} y={center} fontSize={11} fill={colors.gold} alignmentBaseline="middle">
          ASC
        </SvgText>
      )}
    </Svg>
  );
}
