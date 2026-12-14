import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ORBIT_V28_DEFAULTS, sanitizeOrbitV28Settings } from "../src/lib/orbitV28.ts";

const ROOT = path.resolve(import.meta.dirname, "..");

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const srgb = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0]! + 0.7152 * srgb[1]! + 0.0722 * srgb[2]!;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(hexToRgb(fg));
  const l2 = relativeLuminance(hexToRgb(bg));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function extractBlock(source: string, selector: string): string {
  const idx = source.indexOf(selector);
  assert.notEqual(idx, -1, `Selector not found: ${selector}`);
  const start = source.indexOf("{", idx);
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}") {
      depth--;
      if (depth === 0) return source.slice(start + 1, i);
    }
  }
  throw new Error(`Unclosed CSS block for ${selector}`);
}

function readToken(block: string, token: string): string {
  const match = new RegExp(`${token}\\s*:\\s*([^;/*]+)`).exec(block);
  assert.ok(match, `Token ${token} missing`);
  return match[1]!.replace(/\s*!important\s*$/, "").trim();
}

test("Orbit v28 settings sanitizer preserves valid values and falls back cleanly", () => {
  assert.deepEqual(sanitizeOrbitV28Settings(null), ORBIT_V28_DEFAULTS);
  assert.deepEqual(
    sanitizeOrbitV28Settings({
      density: "compact",
      reducedMotion: true,
      compactSidebar: true,
      showFloatingFolders: false,
      sidebarTone: "indigo",
    }),
    {
      density: "compact",
      reducedMotion: true,
      compactSidebar: true,
      showFloatingFolders: false,
      sidebarTone: "indigo",
    },
  );
  assert.equal(sanitizeOrbitV28Settings({ density: "invalid" as any }).density, "default");
  assert.equal(sanitizeOrbitV28Settings({ sidebarTone: "invalid" as any }).sidebarTone, "emerald");
});

test("Orbit v28 is default theme with Montserrat font, sidebar tones, popup contrast, closure cards, fleet highlight, and Reforma Canavieiras", () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const mainTsx = fs.readFileSync(path.join(ROOT, "src/main.tsx"), "utf8");
  const layoutTsx = fs.readFileSync(path.join(ROOT, "src/components/Layout.tsx"), "utf8");
  const configTsx = fs.readFileSync(path.join(ROOT, "src/pages/Configuracoes.tsx"), "utf8");
  const foldersTsx = fs.readFileSync(path.join(ROOT, "src/components/OrbitFloatingFolders.tsx"), "utf8");
  const orbitCss = fs.readFileSync(path.join(ROOT, "src/styles/orbit-v28.css"), "utf8");
  const appTsx = fs.readFileSync(path.join(ROOT, "src/App.tsx"), "utf8");
  const trackingTs = fs.readFileSync(path.join(ROOT, "src/lib/maintenanceTracking.ts"), "utf8");

  assert.match(indexHtml, /family=Montserrat:wght@400;500;600;700/);
  assert.match(indexHtml, /class="theme-orbit-v28"/);
  assert.match(indexHtml, /data-orbit-sidebar/);
  assert.match(mainTsx, /import '\.\/styles\/orbit-v28\.css';\s*\nimport \{ registerAppServiceWorker \}/);

  assert.match(layoutTsx, /isOrbitV28 && currentPage !== "gestao-ordens-manutencao"/);
  assert.match(layoutTsx, /<OrbitFloatingFolders/);
  assert.match(layoutTsx, /ov28-side-colors/);
  assert.match(layoutTsx, /reformas-canavieiras/);
  assert.match(appTsx, /case "reformas-canavieiras":/);
  assert.match(trackingTs, /"reformas-canavieiras": "Controle de Reforma Carretas Canavieiras"/);
  assert.match(foldersTsx, /currentPage === 'gestao-ordens-manutencao'/);
  assert.match(foldersTsx, /DEFAULT_MINIMIZED_PAGES[\s\S]*'programacoes'[\s\S]*'exportar'/);
  assert.match(foldersTsx, /useState<boolean>\(\(\) =>\s*DEFAULT_MINIMIZED_PAGES\.has\(currentPage\)/);
  assert.doesNotMatch(appTsx, /<PCMIntegrationPanel/);
  assert.doesNotMatch(appTsx, /Controle dos demais equipamentos\./);
  assert.match(appTsx, /<LavagemTabs/);
  assert.match(appTsx, /<MemoizedExportarView/);
  assert.match(configTsx, /<OrbitAppearancePanel/);

  assert.match(orbitCss, /@keyframes ov28Bob/);
  assert.match(orbitCss, /@keyframes ov28CardInBoot/);
  assert.match(orbitCss, /@keyframes ov28ModalIn/);
  assert.match(orbitCss, /@keyframes ov28RowIn/);
  assert.match(orbitCss, /data-orbit-density='compact'/);
  assert.match(orbitCss, /data-orbit-motion='reduced'/);
  assert.match(orbitCss, /data-orbit-sidebar='teal'/);
  assert.match(orbitCss, /\.shell-sidebar__popup \.shell-sidebar__popup-title/);
  assert.match(orbitCss, /\.mt-closure-summary/);
  assert.match(orbitCss, /\.mt-closure-fact--detection/);
  assert.match(orbitCss, /\.mt-fleet-title strong/);
  assert.match(orbitCss, /\.gv8-iframe-frame/);
  assert.match(orbitCss, /height:\s*100dvh\s*!important/);
  assert.match(orbitCss, /@media\s*\(max-width:\s*1023px\),\s*\(max-height:\s*540px\)/);
  assert.match(orbitCss, /@media\s*\(max-height:\s*560px\)/);
  assert.match(orbitCss, /\.ov28-frame \.verdan-watermark-stage/);
  assert.match(orbitCss, /z-index:\s*45\s*!important/);
  assert.match(orbitCss, /--ov-base-font:\s*12\.5px/);
  assert.match(orbitCss, /backdrop-filter:\s*none\s*!important/);
  assert.match(orbitCss, /data-orbit-sidebar='burgundy'/);
  assert.match(orbitCss, /data-orbit-sidebar='violet'/);
  assert.match(layoutTsx, /orientationchange/);
  assert.match(layoutTsx, /\(max-width: 1023px\), \(max-height: 540px\)/);
});

test("Orbit v28 Light & Dark palettes pass strict WCAG AA contrast audit", () => {
  const orbitCss = fs.readFileSync(path.join(ROOT, "src/styles/orbit-v28.css"), "utf8");
  const lightBlock = extractBlock(orbitCss, "html.theme-orbit-v28 {");
  const darkBlock = extractBlock(orbitCss, "html.theme-orbit-v28.theme-orbit-v28-dark,");

  // Light tokens matching Dashboard v28 + deeper robust premium emerald
  const lPanel = readToken(lightBlock, "--ov-panel");
  const lCard = readToken(lightBlock, "--ov-card");
  const lCream = readToken(lightBlock, "--ov-cream");
  const lInk = readToken(lightBlock, "--ov-ink");
  const lInk2 = readToken(lightBlock, "--ov-ink-2");
  const lMuted = readToken(lightBlock, "--ov-muted");
  const lFrameFallback = readToken(lightBlock, "--ov-frame-fallback");

  assert.equal(lPanel, "#f4f7f8");
  assert.equal(lCard, "#ffffff");
  assert.equal(lCream, "#fbf1e1");
  assert.ok(contrastRatio("#ffffff", lFrameFallback) >= 6.0, "Light premium green sidebar vs white text >= 6:1");
  assert.ok(contrastRatio(lInk, lCard) >= 12, "Light ink on card");
  assert.ok(contrastRatio(lInk2, lCard) >= 9, "Light ink-2 on card");
  assert.ok(contrastRatio(lMuted, lCard) >= 5.0, "Light muted on card >= AA");
  assert.ok(contrastRatio(lMuted, lPanel) >= 4.5, "Light muted on panel >= AA");
  assert.ok(contrastRatio(lInk, lCream) >= 11, "Light ink on cream folder");

  // Dark tokens — strict WCAG AA audit so zero dark text appears on dark surfaces
  const dPanel = readToken(darkBlock, "--ov-panel");
  const dCard = readToken(darkBlock, "--ov-card");
  const dSoft = readToken(darkBlock, "--ov-soft");
  const dCream = readToken(darkBlock, "--ov-cream");
  const dInk = readToken(darkBlock, "--ov-ink");
  const dInk2 = readToken(darkBlock, "--ov-ink-2");
  const dMuted = readToken(darkBlock, "--ov-muted");

  assert.ok(contrastRatio(dInk, dCard) >= 13, "Dark ink on card >= 13:1");
  assert.ok(contrastRatio(dInk, dSoft) >= 11, "Dark ink on soft tile >= 11:1");
  assert.ok(contrastRatio(dInk, dCream) >= 12, "Dark ink on dark-cream folder >= 12:1");
  assert.ok(contrastRatio(dInk2, dCard) >= 9, "Dark ink-2 on card >= 9:1");
  assert.ok(contrastRatio(dMuted, dCard) >= 5.0, "Dark muted on card >= 5:1");
  assert.ok(contrastRatio(dMuted, dPanel) >= 6.0, "Dark muted on panel >= 6:1");
  assert.ok(contrastRatio(dMuted, dSoft) >= 4.5, "Dark muted on soft tile >= AA (4.5:1)");
});
