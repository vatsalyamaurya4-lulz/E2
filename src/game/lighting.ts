export type DayPhase = 'DAWN' | 'DAY' | 'GOLDEN' | 'DUSK' | 'NIGHT';

export interface DayCycleState {
  /** Normalized 0..1 progress through the 24-hour day (0.0 = 06:00 Dawn, 0.25 = 12:00 Noon, 0.5 = 18:00 Sunset, 0.75 = 00:00 Midnight). */
  progress: number;
  /** Hour in 0..24 continuous clock space (6.0 at progress 0). */
  hourFloat: number;
  /** Formatted 24-hour railway timetable string, e.g. "18:45". */
  clockText: string;
  phase: DayPhase;
  phaseLabel: string;
  /** 0 = full bright midday, up to ~0.78 = deep moonlit night. */
  darkness: number;
  /** 0 during day, smoothly ramps to 1 at night; drives lanterns, windows, fireflies, and auto headlights. */
  nightFactor: number;
  /** 0..1 warm amber directional glaze during dawn and golden hour. */
  warmGlaze: number;
  /** RGB color of the ambient darkness/twilight wash. */
  ambientRgb: [number, number, number];
  /** RGB color of the directional sun/moon glaze. */
  glazeRgb: [number, number, number];
  /** Subtle directional sun shadow horizontal offset (-1 morning east -> +1 evening west). */
  shadowOffsetX: number;
}

interface ColorStop {
  t: number;
  darkness: number;
  nightFactor: number;
  warmGlaze: number;
  ambient: [number, number, number];
  glaze: [number, number, number];
}

// Progress 0.00 = 06:00 Dawn
// Progress 0.12 = 08:52 Morning
// Progress 0.25 = 12:00 Midday Sun
// Progress 0.42 = 16:05 Late Afternoon
// Progress 0.50 = 18:00 Golden Hour
// Progress 0.58 = 19:55 Dusk Twilight
// Progress 0.66 = 21:50 Nightfall
// Progress 0.78 = 00:43 Deep Midnight
// Progress 0.90 = 03:36 Pre-Dawn
// Progress 0.96 = 05:02 First Light
// Progress 1.00 = 06:00 Dawn
const CYCLE_STOPS: ColorStop[] = [
  {
    t: 0.0,
    darkness: 0.28,
    nightFactor: 0.32,
    warmGlaze: 0.24,
    ambient: [72, 54, 78],
    glaze: [255, 174, 118],
  },
  {
    t: 0.08,
    darkness: 0.08,
    nightFactor: 0.05,
    warmGlaze: 0.16,
    ambient: [110, 128, 120],
    glaze: [255, 224, 162],
  },
  {
    t: 0.16,
    darkness: 0.0,
    nightFactor: 0.0,
    warmGlaze: 0.06,
    ambient: [40, 62, 34],
    glaze: [255, 248, 214],
  },
  {
    t: 0.4,
    darkness: 0.0,
    nightFactor: 0.0,
    warmGlaze: 0.07,
    ambient: [40, 62, 34],
    glaze: [255, 246, 208],
  },
  {
    t: 0.49,
    darkness: 0.14,
    nightFactor: 0.16,
    warmGlaze: 0.26,
    ambient: [118, 66, 38],
    glaze: [255, 164, 76],
  },
  {
    t: 0.57,
    darkness: 0.44,
    nightFactor: 0.62,
    warmGlaze: 0.18,
    ambient: [44, 34, 68],
    glaze: [232, 112, 74],
  },
  {
    t: 0.65,
    darkness: 0.72,
    nightFactor: 0.96,
    warmGlaze: 0.02,
    ambient: [14, 21, 44],
    glaze: [110, 146, 212],
  },
  {
    t: 0.8,
    darkness: 0.78,
    nightFactor: 1.0,
    warmGlaze: 0.0,
    ambient: [10, 16, 36],
    glaze: [98, 134, 204],
  },
  {
    t: 0.91,
    darkness: 0.64,
    nightFactor: 0.88,
    warmGlaze: 0.05,
    ambient: [24, 32, 62],
    glaze: [152, 132, 178],
  },
  {
    t: 0.96,
    darkness: 0.42,
    nightFactor: 0.58,
    warmGlaze: 0.18,
    ambient: [58, 46, 74],
    glaze: [244, 152, 110],
  },
  {
    t: 1.0,
    darkness: 0.28,
    nightFactor: 0.32,
    warmGlaze: 0.24,
    ambient: [72, 54, 78],
    glaze: [255, 174, 118],
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

export function evaluateDayCycle(rawProgress: number): DayCycleState {
  const progress = ((rawProgress % 1) + 1) % 1;
  const hourFloat = (6 + progress * 24) % 24;
  const hh = Math.floor(hourFloat);
  const mm = Math.floor((hourFloat - hh) * 60);
  const clockText = `${hh.toString().padStart(2, '0')}:${mm
    .toString()
    .padStart(2, '0')}`;

  let lo = CYCLE_STOPS[0];
  let hi = CYCLE_STOPS[CYCLE_STOPS.length - 1];
  for (let i = 0; i < CYCLE_STOPS.length - 1; i++) {
    if (progress >= CYCLE_STOPS[i].t && progress <= CYCLE_STOPS[i + 1].t) {
      lo = CYCLE_STOPS[i];
      hi = CYCLE_STOPS[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, hi.t - lo.t);
  const localT = smoothstep((progress - lo.t) / span);

  const darkness = lerp(lo.darkness, hi.darkness, localT);
  const nightFactor = lerp(lo.nightFactor, hi.nightFactor, localT);
  const warmGlaze = lerp(lo.warmGlaze, hi.warmGlaze, localT);
  const ambientRgb = lerpRgb(lo.ambient, hi.ambient, localT);
  const glazeRgb = lerpRgb(lo.glaze, hi.glaze, localT);

  let phase: DayPhase = 'DAY';
  let phaseLabel = 'Daylight';
  if (progress < 0.09 || progress >= 0.94) {
    phase = 'DAWN';
    phaseLabel = 'Dawn';
  } else if (progress < 0.44) {
    phase = 'DAY';
    phaseLabel = 'Daylight';
  } else if (progress < 0.55) {
    phase = 'GOLDEN';
    phaseLabel = 'Golden Hour';
  } else if (progress < 0.64) {
    phase = 'DUSK';
    phaseLabel = 'Dusk';
  } else {
    phase = 'NIGHT';
    phaseLabel = 'Night';
  }

  // Sun sweeps east-to-west during daylight hours
  const shadowOffsetX = Math.cos(progress * Math.PI * 2);

  return {
    progress,
    hourFloat,
    clockText,
    phase,
    phaseLabel,
    darkness,
    nightFactor,
    warmGlaze,
    ambientRgb,
    glazeRgb,
    shadowOffsetX,
  };
}
