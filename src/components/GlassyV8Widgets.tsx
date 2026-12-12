import React, { useMemo, useRef, useState } from "react";
import { ChevronDown, Plus, Check, TrendingUp, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  type GlassyV8SpatialSettings,
  type GlassyV8WidgetTelemetry,
} from "../lib/glassyV8Spatial";
import { PageType } from "../types";

export interface GlassyV8ToastItem {
  id: number;
  title: string;
  subtitle: string;
}

interface RightRailProps {
  telemetry: GlassyV8WidgetTelemetry;
  spatial: GlassyV8SpatialSettings;
  alertCount: number;
  onNavigate: (page: PageType) => void;
  onOpenSpatialSheet: () => void;
}

const PERIOD_LABELS: Record<"7d" | "30d" | "all", string> = {
  "7d": "7 dias",
  "30d": "30 dias",
  all: "Geral",
};

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`;
  let d = `M ${points[0]!.x.toFixed(2)} ${points[0]!.y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export const GlassyV8RightRail = React.memo(function GlassyV8RightRail({
  telemetry,
  spatial,
  alertCount,
  onNavigate,
  onOpenSpatialSheet,
}: RightRailProps) {
  const [hoveredPill, setHoveredPill] = useState<number | null>(null);
  const [period, setPeriod] = useState<"7d" | "30d" | "all">("all");
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
  const [scrubIdx, setScrubIdx] = useState<number | null>(null);

  const series = telemetry.trendSeries[period];

  const chartCoords = useMemo(() => {
    const w = 100;
    const h = 100;
    const padTop = 14;
    const padBottom = 16;
    const maxVal = Math.max(...series.map((p) => p.value), 1);
    const minVal = Math.min(...series.map((p) => p.value), 0);
    const range = Math.max(1, maxVal - minVal);
    return series.map((pt, idx) => {
      const x = series.length > 1 ? (idx / (series.length - 1)) * w : w / 2;
      const norm = (pt.value - minVal) / range;
      const y = h - padBottom - norm * (h - padTop - padBottom);
      return { x, y, ...pt };
    });
  }, [series]);

  const linePath = useMemo(() => buildSmoothPath(chartCoords), [chartCoords]);
  const areaPath = useMemo(() => {
    if (!linePath || chartCoords.length === 0) return "";
    const last = chartCoords[chartCoords.length - 1]!;
    const first = chartCoords[0]!;
    return `${linePath} L ${last.x.toFixed(2)} 104 L ${first.x.toFixed(2)} 104 Z`;
  }, [linePath, chartCoords]);

  const activePointIdx = scrubIdx ?? Math.max(0, chartCoords.length - 1);
  const activePoint = chartCoords[activePointIdx] ?? { x: 100, y: 20, label: "Hoje", value: 0 };

  const formattedTotal = new Intl.NumberFormat("pt-BR").format(telemetry.totalActive);
  const formattedRate = `${telemetry.completionRatePct.toFixed(1)}%`;
  const formattedPeriodTotal = new Intl.NumberFormat("pt-BR").format(
    Math.max(
      telemetry.totalActive,
      series.reduce((acc, item) => acc + item.value, 0),
    ),
  );

  return (
    <aside className="gv8-facet gv8-right" aria-label="Painel de telemetria rápida da usina">
      {/* Widget 1: Royal Blue Liquid Caustic Card (Contacts counterpart) */}
      <section
        className="gv8-win gv8-widget gv8-contacts gv8-hl"
        style={{ "--n": 0 } as React.CSSProperties}
      >
        <div className="gv8-water" aria-hidden="true" />
        <div className="gv8-card-head">
          <button
            type="button"
            className="gv8-widget-title-btn"
            onClick={() => onNavigate("programacoes")}
            title="Abrir Lavagem / Lubrificação"
          >
            <h3>Frota Ativa</h3>
          </button>
          <span className="gv8-grip" aria-hidden="true">
            <i /><i /><i /><i />
          </span>
        </div>

        <strong className="gv8-figure">{formattedTotal}</strong>
        <div className="gv8-sub">
          <span>{telemetry.completedCount} concluídas</span>
          <span className="gv8-trend">
            <TrendingUp size={11} aria-hidden="true" />
            {Math.round(telemetry.completionRatePct)}%
          </span>
        </div>

        <div
          className="gv8-pills"
          onMouseLeave={() => setHoveredPill(null)}
          role="list"
          aria-label="Distribuição operacional dos últimos 8 dias"
        >
          {telemetry.pillBars.map((bar, idx) => {
            const isHover = hoveredPill === idx;
            const isDim = hoveredPill !== null && hoveredPill !== idx;
            return (
              <div
                key={bar.key}
                role="listitem"
                className={`gv8-pill-col${isHover ? " on" : ""}${isDim ? " dim" : ""}`}
                onMouseEnter={() => setHoveredPill(idx)}
              >
                <div className="gv8-pill-track">
                  {isHover && (
                    <div className="gv8-chip-tip gv8-chip-tip-up">
                      <span>{bar.fullLabel}</span>
                      <strong>{bar.count}</strong>
                    </div>
                  )}
                  {bar.isLive && <span className="gv8-pill-dot" aria-hidden="true" />}
                  <div
                    className={`gv8-pill${bar.isLive ? " live" : ""}`}
                    style={
                      {
                        height: `${bar.heightPct}%`,
                        "--i": idx,
                      } as React.CSSProperties
                    }
                  />
                </div>
                <span>{bar.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Widget 2: Warm Frosted Glass Card with White Circular + Button (Credits counterpart) */}
      <section
        className="gv8-win gv8-widget gv8-credits gv8-hl"
        style={{ "--n": 1 } as React.CSSProperties}
      >
        <div className="gv8-card-head">
          <h3>
            <SlidersHorizontal size={15} aria-hidden="true" />
            Eficiência V8
          </h3>
          <span className="gv8-grip" aria-hidden="true">
            <i /><i /><i /><i />
          </span>
        </div>
        <div className="gv8-credits-row">
          <strong className="gv8-figure">{formattedRate}</strong>
          <span className="gv8-used">
            {alertCount > 0 ? `${alertCount} atrasadas` : `${spatial.curvature}° · ${spatial.frost}px`}
          </span>
          <button
            type="button"
            className="gv8-plus-btn"
            onClick={onOpenSpatialSheet}
            aria-label="Abrir controles espaciais e ações rápidas V8"
            title="Controles espaciais e ações rápidas"
          >
            <Plus size={18} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Widget 3: Dark Smoked Obsidian Glass Card with Smooth SVG Line Chart (Texts Sent counterpart) */}
      <section
        className="gv8-win gv8-widget gv8-texts gv8-hl"
        style={{ "--n": 2 } as React.CSSProperties}
      >
        <div className="gv8-card-head">
          <button
            type="button"
            className="gv8-widget-title-btn"
            onClick={() => onNavigate("central-gerencial")}
            title="Abrir Central Gerencial"
          >
            <h3>Ritmo da Usina</h3>
          </button>
          <div className={`gv8-select small${periodMenuOpen ? " open" : ""}`}>
            <button
              type="button"
              className="gv8-select-btn"
              aria-expanded={periodMenuOpen}
              onClick={() => setPeriodMenuOpen((v) => !v)}
            >
              <span>{PERIOD_LABELS[period]}</span>
              <ChevronDown size={13} aria-hidden="true" />
            </button>
            <div className="gv8-menu to-right" role="menu">
              {(["7d", "30d", "all"] as const).map((key, idx) => (
                <button
                  key={key}
                  type="button"
                  role="menuitem"
                  className={period === key ? "on" : ""}
                  style={{ "--i": idx } as React.CSSProperties}
                  onClick={() => {
                    setPeriod(key);
                    setPeriodMenuOpen(false);
                    setScrubIdx(null);
                  }}
                >
                  <span>{PERIOD_LABELS[key]}</span>
                  {period === key && <Check size={14} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <strong className="gv8-figure">{formattedPeriodTotal}</strong>
        <div className="gv8-sub">
          <span>{telemetry.todayCount} hoje</span>
          <span className="gv8-trend">
            <TrendingUp size={11} aria-hidden="true" />
            {telemetry.pendingCount} ativas
          </span>
        </div>

        <div className="gv8-area" onMouseLeave={() => setScrubIdx(null)}>
          <div className="gv8-area-plot">
            <svg viewBox="0 0 100 104" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="gv8AreaFillGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.01)" />
                </linearGradient>
              </defs>
              {areaPath && (
                <path
                  key={`fill-${period}`}
                  className="gv8-area-fill"
                  d={areaPath}
                  fill="url(#gv8AreaFillGrad)"
                />
              )}
              {linePath && (
                <path
                  key={`line-${period}`}
                  className="gv8-area-line"
                  d={linePath}
                  pathLength={1}
                />
              )}
            </svg>

            {scrubIdx !== null && (
              <div
                className="gv8-area-cursor"
                style={{ left: `${activePoint.x}%` }}
                aria-hidden="true"
              />
            )}

            <div
              className="gv8-area-dot"
              style={{ left: `${activePoint.x}%`, top: `${(activePoint.y / 104) * 100}%` }}
              aria-hidden="true"
            />

            {scrubIdx !== null && (
              <div
                className="gv8-chip-tip"
                style={{
                  left: `${Math.min(82, Math.max(18, activePoint.x))}%`,
                  bottom: "calc(100% - 4px)",
                }}
              >
                <span>{activePoint.label}</span>
                <strong>{activePoint.value}</strong>
              </div>
            )}

            <div className="gv8-area-hit" aria-hidden="true">
              {chartCoords.map((pt, idx) => (
                <i key={pt.label + idx} onMouseEnter={() => setScrubIdx(idx)} />
              ))}
            </div>
          </div>

          <div className="gv8-area-x" aria-hidden="true">
            <span>{series[0]?.label ?? ""}</span>
            <span>{series[Math.floor(series.length / 3)]?.label ?? ""}</span>
            <span>{series[Math.floor((series.length * 2) / 3)]?.label ?? ""}</span>
            <span>{series[series.length - 1]?.label ?? ""}</span>
          </div>
        </div>
      </section>
    </aside>
  );
});

interface GrabberProps {
  curvature: number;
  onRecenter: () => void;
  onCurvatureChange: (nextDeg: number) => void;
  onBendingChange: (bending: boolean) => void;
}

export const GlassyV8Grabber = React.memo(function GlassyV8Grabber({
  curvature,
  onRecenter,
  onCurvatureChange,
  onBendingChange,
}: GrabberProps) {
  const dragRef = useRef<{ startX: number; startCurve: number } | null>(null);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startX: event.clientX, startCurve: curvature };
    onBendingChange(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = event.clientX - dragRef.current.startX;
    const next = Math.min(24, Math.max(0, Math.round(dragRef.current.startCurve + dx * 0.12)));
    onCurvatureChange(next);
  };

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    onBendingChange(false);
  };

  return (
    <div className="gv8-grabber" role="region" aria-label="Barra espacial visionOS">
      <button
        type="button"
        className="gv8-g-dot"
        data-tip="Centralizar"
        aria-label="Centralizar janelas espaciais"
        onClick={onRecenter}
      />
      <div
        role="slider"
        tabIndex={0}
        aria-label="Curvatura dos painéis 3D"
        aria-valuemin={0}
        aria-valuemax={24}
        aria-valuenow={curvature}
        className="gv8-g-bar"
        data-tip={`Arraste para curvar · ${curvature}°`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            onCurvatureChange(Math.min(24, curvature + 2));
          } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            onCurvatureChange(Math.max(0, curvature - 2));
          }
        }}
      />
    </div>
  );
});

export const GlassyV8Toasts = React.memo(function GlassyV8Toasts({
  toasts,
}: {
  toasts: readonly GlassyV8ToastItem[];
}) {
  if (!toasts.length) return null;
  return (
    <div className="gv8-toasts" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className="gv8-toast">
          <span className="gv8-toast-ic" aria-hidden="true">
            <Sparkles size={16} />
          </span>
          <div>
            <strong>{toast.title}</strong>
            <span>{toast.subtitle}</span>
          </div>
        </div>
      ))}
    </div>
  );
});
