import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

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
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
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
  const match = new RegExp(`${token}\\s*:\\s*([^;]+);`).exec(block);
  assert.ok(match, `Token ${token} missing`);
  return match[1]!.replace(/\s*!important\s*$/, "").trim();
}

test("Beacon (Dashboard v65) is default theme with Light & Dark modes, Geist fonts, and floating dock", () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const mainTsx = fs.readFileSync(path.join(ROOT, "src/main.tsx"), "utf8");
  const layoutTsx = fs.readFileSync(path.join(ROOT, "src/components/Layout.tsx"), "utf8");
  const beaconCss = fs.readFileSync(path.join(ROOT, "src/styles/beacon.css"), "utf8");

  assert.match(indexHtml, /family=Geist:wght@300\.\.700/);
  assert.match(indexHtml, /family=Geist\+Mono:wght@400;500/);
  assert.match(indexHtml, /class="theme-beacon"/);
  assert.match(mainTsx, /import '\.\/styles\/beacon\.css';\s*\nimport \{ registerAppServiceWorker \}/);

  assert.match(layoutTsx, /className="bc-dock"/);
  assert.match(layoutTsx, /handleBeaconDockMove/);
  assert.match(layoutTsx, /bc-theme-toggle/);

  assert.match(beaconCss, /@keyframes bcCardIn/);
  assert.match(beaconCss, /@keyframes bcDockIn/);
  assert.match(beaconCss, /@keyframes bcDockRise/);
  assert.match(beaconCss, /@keyframes bcWordIn/);
  assert.match(beaconCss, /html\.theme-fade \*/);
  assert.match(beaconCss, /prefers-reduced-motion: reduce/);
  assert.match(beaconCss, /\.gv8-iframe-frame/);
});

test("Beacon Light & Dark palettes match Dashboard v65 and pass WCAG AA text contrast", () => {
  const beaconCss = fs.readFileSync(path.join(ROOT, "src/styles/beacon.css"), "utf8");
  const lightBlock = extractBlock(beaconCss, "html.theme-beacon {");
  const darkBlock = extractBlock(beaconCss, "html.theme-beacon.theme-beacon-dark,");

  assert.equal(readToken(lightBlock, "--page"), "#f2f1ee");
  assert.equal(readToken(lightBlock, "--card"), "#ffffff");
  assert.equal(readToken(lightBlock, "--c1"), "#0e8a63");

  assert.equal(readToken(darkBlock, "--page"), "#0d0d0f");
  assert.equal(readToken(darkBlock, "--card"), "#18181b");
  assert.equal(readToken(darkBlock, "--c1"), "#22a877");

  const lightInk = readToken(lightBlock, "--ink");
  const lightInk2 = readToken(lightBlock, "--ink-2");
  const lightMuted = readToken(lightBlock, "--muted");
  const lightCard = readToken(lightBlock, "--card");
  const lightPage = readToken(lightBlock, "--page");

  assert.ok(contrastRatio(lightInk, lightCard) >= 12, "Light ink on card should be high contrast");
  assert.ok(contrastRatio(lightInk2, lightCard) >= 9, "Light ink-2 on card should exceed AAA");
  assert.ok(contrastRatio(lightMuted, lightCard) >= 4.5, "Light muted on card must pass WCAG AA (4.5:1)");
  assert.ok(contrastRatio(lightMuted, lightPage) >= 4.5, "Light muted on page must pass WCAG AA (4.5:1)");

  const darkInk = readToken(darkBlock, "--ink");
  const darkInk2 = readToken(darkBlock, "--ink-2");
  const darkMuted = readToken(darkBlock, "--muted");
  const darkCard = readToken(darkBlock, "--card");
  const darkPage = readToken(darkBlock, "--page");

  assert.ok(contrastRatio(darkInk, darkCard) >= 12, "Dark ink on card should be high contrast");
  assert.ok(contrastRatio(darkInk2, darkCard) >= 10, "Dark ink-2 on card should exceed AAA");
  assert.ok(contrastRatio(darkMuted, darkCard) >= 4.5, "Dark muted on card must pass WCAG AA (4.5:1)");
  assert.ok(contrastRatio(darkMuted, darkPage) >= 4.5, "Dark muted on page must pass WCAG AA (4.5:1)");
});
