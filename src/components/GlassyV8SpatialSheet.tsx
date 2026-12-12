import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Box,
  Sparkles,
  Eye,
  X,
  RotateCcw,
  RefreshCw,
  Upload,
  Download,
  BarChart3,
  PanelRight,
} from "lucide-react";
import {
  GLASSY_V8_DEFAULTS,
  type GlassyV8SpatialSettings,
} from "../lib/glassyV8Spatial";
import { PageType } from "../types";

interface ControlsGridProps {
  spatial: GlassyV8SpatialSettings;
  onChange: (next: GlassyV8SpatialSettings) => void;
  onReset: () => void;
}

export const GlassyV8SpatialControlsGrid = React.memo(function GlassyV8SpatialControlsGrid({
  spatial,
  onChange,
  onReset,
}: ControlsGridProps) {
  const patch = <K extends keyof GlassyV8SpatialSettings>(
    key: K,
    value: GlassyV8SpatialSettings[K],
  ) => {
    onChange({ ...spatial, [key]: value });
  };

  const curvePct = `${((spatial.curvature - 0) / 24) * 100}%`;
  const depthPct = `${((spatial.depth - 1100) / (2600 - 1100)) * 100}%`;
  const frostPct = `${((spatial.frost - 12) / (48 - 12)) * 100}%`;
  const tintPct = `${((spatial.tint - 10) / (60 - 10)) * 100}%`;

  return (
    <div className="gv8-set-grid">
      {/* Column 1: Spatial layout */}
      <div className="gv8-card gv8-set-group">
        <h2>
          <Box size={16} aria-hidden="true" />
          Layout espacial
        </h2>
        <label className="gv8-slider">
          <div className="gv8-slider-top">
            <b>Curvatura</b>
            <output>{spatial.curvature}°</output>
          </div>
          <input
            type="range"
            min={0}
            max={24}
            step={1}
            value={spatial.curvature}
            style={{ "--p": curvePct } as React.CSSProperties}
            onChange={(e) => patch("curvature", Number(e.target.value))}
          />
          <small>Ângulo dos painéis laterais 3D. Você também pode arrastar a barra inferior.</small>
        </label>

        <label className="gv8-slider">
          <div className="gv8-slider-top">
            <b>Profundidade</b>
            <output>{spatial.depth}px</output>
          </div>
          <input
            type="range"
            min={1100}
            max={2600}
            step={50}
            value={spatial.depth}
            style={{ "--p": depthPct } as React.CSSProperties}
            onChange={(e) => patch("depth", Number(e.target.value))}
          />
          <small>Menor valor aproxima a câmera para um efeito 3D mais intenso.</small>
        </label>

        <div className="gv8-set-row">
          <div>
            <b>Head tracking</b>
            <small>Opcional: inclina a perspectiva ao mover o mouse (desligado por padrão para máxima fluidez).</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={spatial.headTracking}
            aria-label="Ativar ou desativar Head tracking"
            className={`gv8-switch${spatial.headTracking ? " on" : ""}`}
            onClick={() => patch("headTracking", !spatial.headTracking)}
          >
            <i />
          </button>
        </div>
      </div>

      {/* Column 2: Glass */}
      <div className="gv8-card gv8-set-group">
        <h2>
          <Sparkles size={16} aria-hidden="true" />
          Vidro
        </h2>
        <label className="gv8-slider">
          <div className="gv8-slider-top">
            <b>Frost (Desfoque)</b>
            <output>{spatial.frost}px</output>
          </div>
          <input
            type="range"
            min={12}
            max={48}
            step={1}
            value={spatial.frost}
            style={{ "--p": frostPct } as React.CSSProperties}
            onChange={(e) => patch("frost", Number(e.target.value))}
          />
          <small>Intensidade do vidro fosco sobre a imagem da usina e oficina.</small>
        </label>

        <label className="gv8-slider">
          <div className="gv8-slider-top">
            <b>Opacidade (Tint)</b>
            <output>{spatial.tint}%</output>
          </div>
          <input
            type="range"
            min={10}
            max={60}
            step={1}
            value={spatial.tint}
            style={{ "--p": tintPct } as React.CSSProperties}
            onChange={(e) => patch("tint", Number(e.target.value))}
          />
          <small>Vidro mais denso reforça o contraste sobre áreas ensolaradas.</small>
        </label>

        <div className="gv8-set-row">
          <div>
            <b>Painel lateral direito</b>
            <small>Exibe os 3 widgets curvos de telemetria rápida da usina.</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={spatial.showRightRail}
            aria-label="Exibir painel lateral direito"
            className={`gv8-switch${spatial.showRightRail ? " on" : ""}`}
            onClick={() => patch("showRightRail", !spatial.showRightRail)}
          >
            <i />
          </button>
        </div>
      </div>

      {/* Column 3: Motion & Brand */}
      <div className="gv8-card gv8-set-group">
        <h2>
          <Eye size={16} aria-hidden="true" />
          Movimento & Usina
        </h2>
        <div className="gv8-set-row" style={{ borderTop: 0, paddingTop: 0 }}>
          <div>
            <b>Animações</b>
            <small>Entradas 3D, transições entre menus e micro-interações.</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={spatial.animations}
            aria-label="Ativar ou desativar animações"
            className={`gv8-switch${spatial.animations ? " on" : ""}`}
            onClick={() => patch("animations", !spatial.animations)}
          >
            <i />
          </button>
        </div>

        <div className="gv8-set-row gv8-set-row--profile">
          <div className="gv8-set-profile-top">
            <img src="/logo.png" alt="Branco Peres" className="gv8-set-me" />
            <div>
              <b>Branco Peres Agro</b>
              <small>Usina · Oficina · Lavador · Borracharia</small>
            </div>
          </div>
          <button
            type="button"
            className="gv8-chip"
            onClick={onReset}
            title="Restaurar padrão Glassy V8 (16°, 1700px, 22px, 30%)"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Restaurar padrão
          </button>
        </div>

        <div className="gv8-set-row">
          <div>
            <b>Padrão original V8</b>
            <small>
              {GLASSY_V8_DEFAULTS.curvature}° curva · {GLASSY_V8_DEFAULTS.depth}px ·{" "}
              {GLASSY_V8_DEFAULTS.frost}px frost · {GLASSY_V8_DEFAULTS.tint}% tint
            </small>
          </div>
        </div>
      </div>
    </div>
  );
});

interface SpatialSheetProps {
  open: boolean;
  onClose: () => void;
  spatial: GlassyV8SpatialSettings;
  onChange: (next: GlassyV8SpatialSettings) => void;
  onReset: () => void;
  onNavigate: (page: PageType) => void;
  onRefresh: () => void;
}

export const GlassyV8SpatialSheet = React.memo(function GlassyV8SpatialSheet({
  open,
  onClose,
  spatial,
  onChange,
  onReset,
  onNavigate,
  onRefresh,
}: SpatialSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="gv8-sheet-wrap" role="presentation" onClick={onClose}>
      <div
        className="gv8-sheet gv8-spatial-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Controles espaciais Glassy Dashboard V8"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="gv8-spatial-modal__head">
          <div className="gv8-tu-ic">
            <img src="/logo.png" alt="Branco Peres" className="gv8-tu-logo" />
          </div>
          <div>
            <h2>Espaço Glassy V8</h2>
            <p>Ajuste o vidro 3D ao vivo ou acesse atalhos operacionais da usina</p>
          </div>
          <button
            type="button"
            className="gv8-round-btn"
            aria-label="Fechar controles espaciais"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </header>

        <div className="gv8-quick-grid">
          <button
            type="button"
            className="gv8-tu-amt"
            style={{ "--i": 0 } as React.CSSProperties}
            onClick={() => {
              onRefresh();
              onClose();
            }}
          >
            <RefreshCw size={17} />
            <strong>Sincronizar</strong>
            <span>Atualizar base</span>
          </button>
          <button
            type="button"
            className="gv8-tu-amt on"
            style={{ "--i": 1 } as React.CSSProperties}
            onClick={() => {
              onNavigate("central-gerencial");
              onClose();
            }}
          >
            <em>BI</em>
            <BarChart3 size={17} />
            <strong>Central</strong>
            <span>Indicadores</span>
          </button>
          <button
            type="button"
            className="gv8-tu-amt"
            style={{ "--i": 2 } as React.CSSProperties}
            onClick={() => {
              onNavigate("importar");
              onClose();
            }}
          >
            <Upload size={17} />
            <strong>Importar</strong>
            <span>PDF / Excel</span>
          </button>
          <button
            type="button"
            className="gv8-tu-amt"
            style={{ "--i": 3 } as React.CSSProperties}
            onClick={() => {
              onNavigate("exportar");
              onClose();
            }}
          >
            <Download size={17} />
            <strong>Exportar</strong>
            <span>Relatórios</span>
          </button>
        </div>

        <GlassyV8SpatialControlsGrid
          spatial={spatial}
          onChange={onChange}
          onReset={onReset}
        />

        <div className="gv8-spatial-modal__foot">
          <button
            type="button"
            className="gv8-cta ghost sm"
            onClick={() => onChange({ ...spatial, showRightRail: !spatial.showRightRail })}
          >
            <PanelRight size={15} />
            {spatial.showRightRail ? "Ocultar widgets laterais" : "Mostrar widgets laterais"}
          </button>
          <button type="button" className="gv8-cta sm" onClick={onClose}>
            Concluir ajustes
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
});
