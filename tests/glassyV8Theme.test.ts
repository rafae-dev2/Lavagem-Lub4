import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  GLASSY_V8_DEFAULTS,
  buildGlassyV8Telemetry,
  sanitizeGlassyV8Settings,
} from "../src/lib/glassyV8Spatial.ts";
import { auditThemeSurfaceContrast } from "../src/lib/wcagContrast.ts";
import type { Programacao } from "../src/types/index.ts";

const ROOT = path.resolve(import.meta.dirname, "..");

function extractCssBlock(source: string, selectorRegex: RegExp): string {
  const match = selectorRegex.exec(source);
  assert.ok(match, `CSS block not found for ${selectorRegex}`);
  const start = source.indexOf("{", match.index);
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}") {
      depth--;
      if (depth === 0) return source.slice(start + 1, i);
    }
  }
  throw new Error("Unclosed CSS block");
}

function readToken(block: string, name: string): string {
  const re = new RegExp(`${name}\\s*:\\s*([^;]+);`);
  const match = re.exec(block);
  assert.ok(match, `Token ${name} missing`);
  return match[1]!.replace(/\s*!important\s*$/, "").trim();
}

test("Glassy Dashboard V8 is configured as default theme with Fraunces font and ultra-realistic mill backdrop", () => {
  const themeCtx = fs.readFileSync(path.join(ROOT, "src/contexts/ThemeContext.tsx"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const layoutTsx = fs.readFileSync(path.join(ROOT, "src/components/Layout.tsx"), "utf8");

  assert.match(themeCtx, /const DEFAULT_THEME: Theme = 'glassy-v8';/);
  assert.match(themeCtx, /const THEME_DEFAULT_VERSION = 'glassy-v8-v10\.31';/);
  assert.match(themeCtx, /key:\s*'glassy-v8'/);

  assert.match(indexHtml, /<html lang="pt-BR" class="dark theme-glassy-v8">/);
  assert.match(indexHtml, /href="\/glassy-v8-usina-bg\.jpg"/);
  assert.match(indexHtml, /family=Fraunces:/);
  assert.match(indexHtml, /v === 'glassy-v8-v10\.31'.*:\s*'glassy-v8'/);

  assert.match(layoutTsx, /gv8-env-photo/);
  assert.match(layoutTsx, /gv8-nav-ind/);
  assert.match(layoutTsx, /gv8-ov-me/);
  assert.match(layoutTsx, /t\.key === "glassy-v8"[\s\S]*?Padrão/);

  assert.equal(fs.existsSync(path.join(ROOT, "public/glassy-v8-usina-bg.jpg")), true);
  assert.equal(fs.existsSync(path.join(ROOT, "public/logo.png")), true);
});

test("glassy-v8.css defines exact Glassy V8 tokens, 3D spatial animations, and passes WCAG AA contrast", () => {
  const css = fs.readFileSync(path.join(ROOT, "src/styles/glassy-v8.css"), "utf8");
  const block = extractCssBlock(css, /^html\.theme-glassy-v8\s*\{/m);

  for (const requiredKeyframe of [
    "@keyframes gv8EnvIn",
    "@keyframes gv8MainIn",
    "@keyframes gv8SideIn",
    "@keyframes gv8RightIn",
    "@keyframes gv8SlideIn",
    "@keyframes gv8PageIn",
    "@keyframes gv8CardIn",
    "@keyframes gv8WordIn",
    "@keyframes gv8RiseBlur",
    "@keyframes gv8BarUp",
    "@keyframes gv8Draw",
    "@keyframes gv8Drift",
    "@keyframes gv8SheetIn",
    "@keyframes gv8ToastIn",
  ]) {
    assert.ok(css.includes(requiredKeyframe), `Missing keyframe ${requiredKeyframe}`);
  }

  assert.ok(css.includes("/glassy-v8-usina-bg.jpg"));
  assert.ok(css.includes("rotateY(var(--gv8-curve))"));
  assert.ok(css.includes("rotateY(calc(var(--gv8-curve) * -1))"));
  assert.ok(css.includes("translate: 0 0 -90px"));

  const contrast = auditThemeSurfaceContrast({
    theme: "glassy-v8",
    backdrop: "#5c4d3e",
    bgCard: readToken(block, "--bg-card"),
    glassCardStop: readToken(block, "--glass-card-bg"),
    textPrimary: readToken(block, "--text-primary"),
    textSecondary: readToken(block, "--text-secondary"),
    textTertiary: readToken(block, "--text-tertiary"),
    textMuted: readToken(block, "--text-muted"),
  });

  assert.equal(contrast.allPassAA, true, `glassy-v8 WCAG AA failed: ${JSON.stringify(contrast)}`);
});

test("sanitizeGlassyV8Settings clamps bounds and buildGlassyV8Telemetry builds 8-bar pill and 7-point rhythm series", () => {
  const sanitized = sanitizeGlassyV8Settings({
    curvature: 99,
    depth: 200,
    frost: 4,
    tint: 95,
    headTracking: false,
  });
  assert.equal(sanitized.curvature, 24);
  assert.equal(sanitized.depth, 1100);
  assert.equal(sanitized.frost, 12);
  assert.equal(sanitized.tint, 60);
  assert.equal(sanitized.headTracking, false);
  assert.equal(sanitized.animations, GLASSY_V8_DEFAULTS.animations);

  const now = new Date(2026, 11, 12, 10, 0, 0);
  const sample: Programacao[] = [
    {
      id: "1",
      frota: "4101",
      numeroOS: "1001",
      descricaoEquipamento: "Trator T8",
      descricaoPonto: "Lavador",
      dataProgramada: "2026-12-12",
      horario: "08:00",
      situacao: "ENCERRADO",
      observacao: "",
    },
    {
      id: "2",
      frota: "5102",
      numeroOS: "1002",
      descricaoEquipamento: "Caminhão Scania",
      descricaoPonto: "Oficina",
      dataProgramada: "2026-12-11",
      horario: "10:00",
      situacao: "ATRASADO",
      observacao: "",
    },
  ];

  const telemetry = buildGlassyV8Telemetry(sample, undefined, now);
  assert.equal(telemetry.totalActive, 2);
  assert.equal(telemetry.completedCount, 1);
  assert.equal(telemetry.overdueCount, 1);
  assert.equal(telemetry.completionRatePct, 50);
  assert.equal(telemetry.todayCount, 1);
  assert.equal(telemetry.pillBars.length, 8);
  assert.equal(telemetry.pillBars[7]!.isLive, true);
  assert.equal(telemetry.pillBars[7]!.count, 1);
  assert.equal(telemetry.trendSeries["7d"].length, 7);
  assert.equal(telemetry.trendSeries["30d"].length, 7);
  assert.equal(telemetry.trendSeries.all.length, 7);
});

test("Glassy V8 preserves 60fps single-pass GPU glass, native white Gestão de Ordens iframe, and normal company-logo favicon", () => {
  const css = fs.readFileSync(path.join(ROOT, "src/styles/glassy-v8.css"), "utf8");
  const ordensTsx = fs.readFileSync(path.join(ROOT, "src/pages/GestaoOrdensManutencao.tsx"), "utf8");
  const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

  assert.equal(GLASSY_V8_DEFAULTS.frost, 22);
  assert.equal(GLASSY_V8_DEFAULTS.headTracking, false);

  assert.ok(css.includes(".gv8-space *"), "Single-pass glass strip rule must exist");
  assert.ok(!/(?:^|[\s{;])filter:\s*blur\(/m.test(css), "Keyframes must not animate filter: blur()");
  assert.ok(!css.includes("data:image/svg+xml"), "Caustic overlay must not use SVG feTurbulence repaints");
  assert.ok(css.includes("content-visibility: auto;"), "Long lists must virtualize offscreen cards");

  assert.ok(!ordensTsx.includes("invert("), "Gestão de Ordens iframe must stay in native white mode");
  assert.match(ordensTsx, /colorScheme:\s*'light'/);
  assert.match(ordensTsx, /#ffffff/);

  assert.match(indexHtml, /<link rel="icon" type="image\/png" href="\/logo\.png\?v=2" \/>/);
});
