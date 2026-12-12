import type { DashboardStats, Programacao } from "../types";

export interface GlassyV8SpatialSettings {
  curvature: number; // degrees: 0..24 (default 16)
  depth: number; // perspective px: 1100..2600 (default 1700)
  frost: number; // blur px: 12..48 (default 22)
  tint: number; // percent: 10..60 (default 30)
  headTracking: boolean;
  animations: boolean;
  showRightRail: boolean;
}

export const GLASSY_V8_DEFAULTS: Readonly<GlassyV8SpatialSettings> = {
  curvature: 16,
  depth: 1700,
  frost: 22,
  tint: 30,
  headTracking: false,
  animations: true,
  showRightRail: true,
};

export const GLASSY_V8_STORAGE_KEY = "bp-glassy-v8-spatial";
const GLASSY_V8_PERF_PROFILE_KEY = "bp-glassy-v8-perf-v2";
export const GLASSY_V8_EVENT = "bp:glassy-v8-spatial-changed";

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeGlassyV8Settings(
  input: Partial<GlassyV8SpatialSettings> | null | undefined,
): GlassyV8SpatialSettings {
  const src = input ?? {};
  return {
    curvature: clamp(
      typeof src.curvature === "number" ? Math.round(src.curvature) : GLASSY_V8_DEFAULTS.curvature,
      0,
      24,
    ),
    depth: clamp(
      typeof src.depth === "number" ? Math.round(src.depth) : GLASSY_V8_DEFAULTS.depth,
      1100,
      2600,
    ),
    frost: clamp(
      typeof src.frost === "number" ? Math.round(src.frost) : GLASSY_V8_DEFAULTS.frost,
      12,
      48,
    ),
    tint: clamp(
      typeof src.tint === "number" ? Math.round(src.tint) : GLASSY_V8_DEFAULTS.tint,
      10,
      60,
    ),
    headTracking:
      typeof src.headTracking === "boolean"
        ? src.headTracking
        : GLASSY_V8_DEFAULTS.headTracking,
    animations:
      typeof src.animations === "boolean"
        ? src.animations
        : GLASSY_V8_DEFAULTS.animations,
    showRightRail:
      typeof src.showRightRail === "boolean"
        ? src.showRightRail
        : GLASSY_V8_DEFAULTS.showRightRail,
  };
}

export function readGlassyV8Settings(): GlassyV8SpatialSettings {
  if (typeof window === "undefined") return { ...GLASSY_V8_DEFAULTS };
  try {
    const raw = window.localStorage.getItem(GLASSY_V8_STORAGE_KEY);
    if (!raw) return { ...GLASSY_V8_DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<GlassyV8SpatialSettings>;
    const clean = sanitizeGlassyV8Settings(parsed);

    // One-time performance migration for browsers that persisted the legacy heavy defaults
    if (!window.localStorage.getItem(GLASSY_V8_PERF_PROFILE_KEY)) {
      window.localStorage.setItem(GLASSY_V8_PERF_PROFILE_KEY, "1");
      if (clean.frost === 34 && clean.headTracking === true) {
        const migrated: GlassyV8SpatialSettings = {
          ...clean,
          frost: GLASSY_V8_DEFAULTS.frost,
          headTracking: GLASSY_V8_DEFAULTS.headTracking,
        };
        window.localStorage.setItem(GLASSY_V8_STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
    return clean;
  } catch {
    return { ...GLASSY_V8_DEFAULTS };
  }
}

export function saveGlassyV8Settings(next: GlassyV8SpatialSettings): GlassyV8SpatialSettings {
  const clean = sanitizeGlassyV8Settings(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(GLASSY_V8_PERF_PROFILE_KEY, "1");
      window.localStorage.setItem(GLASSY_V8_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // ignore storage quota/privacy mode failures
    }
    window.dispatchEvent(new CustomEvent<GlassyV8SpatialSettings>(GLASSY_V8_EVENT, { detail: clean }));
  }
  return clean;
}

export interface GlassyV8PillBarPoint {
  key: string;
  label: string;
  fullLabel: string;
  count: number;
  heightPct: number;
  isLive?: boolean;
}

export interface GlassyV8TrendPoint {
  label: string;
  value: number;
}

export interface GlassyV8WidgetTelemetry {
  totalActive: number;
  completedCount: number;
  overdueCount: number;
  pendingCount: number;
  completionRatePct: number;
  todayCount: number;
  pillBars: GlassyV8PillBarPoint[];
  trendSeries: {
    "7d": GlassyV8TrendPoint[];
    "30d": GlassyV8TrendPoint[];
    all: GlassyV8TrendPoint[];
  };
}

const WEEKDAY_INITIALS = ["D", "S", "T", "Q", "Q", "S", "S"];
const WEEKDAY_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function toIsoDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildGlassyV8Telemetry(
  schedules: readonly Programacao[] = [],
  stats?: DashboardStats,
  now: Date = new Date(),
): GlassyV8WidgetTelemetry {
  const totalFromStats = stats?.total ?? schedules.length;
  const completedCount =
    stats?.encerrado ?? schedules.filter((s) => s.situacao === "ENCERRADO").length;
  const overdueCount =
    stats?.atrasado ?? schedules.filter((s) => s.situacao === "ATRASADO").length;
  const pendingCount =
    (stats?.pendente ?? schedules.filter((s) => s.situacao === "PENDENTE").length) +
    (stats?.programado ?? schedules.filter((s) => s.situacao === "PROGRAMADO").length) +
    (stats?.andamento ?? schedules.filter((s) => s.situacao === "ANDAMENTO").length);

  const completionRatePct =
    totalFromStats > 0 ? Math.round((completedCount / totalFromStats) * 1000) / 10 : 100;

  // Build 8-bar daily pill sequence ending on today (mirrors Glassy V8 Contacts widget)
  const dayCounts = new Map<string, number>();
  for (const s of schedules) {
    const raw = (s.dataProgramada || "").slice(0, 10);
    if (raw.length === 10) {
      dayCounts.set(raw, (dayCounts.get(raw) ?? 0) + 1);
    }
  }

  const baseDays: { key: string; label: string; fullLabel: string; count: number; isLive: boolean }[] = [];
  for (let offset = 7; offset >= 0; offset--) {
    const d = new Date(now);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    const iso = toIsoDay(d);
    const wd = d.getDay();
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    baseDays.push({
      key: iso,
      label: WEEKDAY_INITIALS[wd] ?? "D",
      fullLabel: offset === 0 ? `Hoje · ${dd}/${mm}` : `${WEEKDAY_NAMES[wd]} · ${dd}/${mm}`,
      count: dayCounts.get(iso) ?? 0,
      isLive: offset === 0,
    });
  }

  const maxDay = Math.max(...baseDays.map((d) => d.count), 0);
  // If no daily schedule timestamps exist in the current 8-day window, distribute by status/volume cleanly
  const fallbackShape = [58, 92, 74, 48, 36, 78, 52, 70];
  const pillBars: GlassyV8PillBarPoint[] = baseDays.map((d, idx) => ({
    ...d,
    heightPct:
      maxDay > 0
        ? Math.max(20, Math.round((d.count / maxDay) * 92))
        : fallbackShape[idx] ?? 50,
  }));

  const todayCount = baseDays[baseDays.length - 1]?.count ?? 0;

  // Build smooth 7-point operational rhythm curves for 7d / 30d / all
  const makeWindowSeries = (spanDays: number, buckets: number): GlassyV8TrendPoint[] => {
    const step = Math.max(1, Math.floor(spanDays / buckets));
    const pts: GlassyV8TrendPoint[] = [];
    for (let i = buckets - 1; i >= 0; i--) {
      const end = new Date(now);
      end.setHours(12, 0, 0, 0);
      end.setDate(end.getDate() - i * step);
      let sum = 0;
      for (let k = 0; k < step; k++) {
        const cur = new Date(end);
        cur.setDate(cur.getDate() - k);
        sum += dayCounts.get(toIsoDay(cur)) ?? 0;
      }
      const dd = String(end.getDate()).padStart(2, "0");
      const mm = String(end.getMonth() + 1).padStart(2, "0");
      pts.push({ label: `${dd}/${mm}`, value: sum });
    }
    const maxV = Math.max(...pts.map((p) => p.value), 0);
    if (maxV === 0) {
      // Gentle baseline contour when schedules haven't finished loading yet
      const base = Math.max(1, totalFromStats);
      const weights = [0.68, 0.56, 0.36, 0.22, 0.31, 0.58, 0.88];
      return pts.map((p, idx) => ({
        label: p.label,
        value: Math.max(0, Math.round(base * (weights[idx % weights.length] ?? 0.5))),
      }));
    }
    return pts;
  };

  return {
    totalActive: totalFromStats,
    completedCount,
    overdueCount,
    pendingCount,
    completionRatePct,
    todayCount,
    pillBars,
    trendSeries: {
      "7d": makeWindowSeries(7, 7),
      "30d": makeWindowSeries(28, 7),
      all: makeWindowSeries(56, 7),
    },
  };
}
