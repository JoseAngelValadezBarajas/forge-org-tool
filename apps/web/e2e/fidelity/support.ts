import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Locator, type Page } from '@playwright/test';
import { createFeature, createProject, createWorkspace } from '../support/api';

// DESIGN-DRIVEN-002. Figma `r10szKLgiIPVi2NBmbjTpm` is the visual source of truth. Everything here
// runs in Chromium with emulated viewports: it is NOT WebView2 or Android evidence.

const here = dirname(fileURLToPath(import.meta.url));
export const REFERENCE_DIR = join(here, '../../../../docs/evidence/design-fidelity-001/reference');
export const EVIDENCE_DIR = process.env.FORGE_EVIDENCE_DIR;

/** The frames show Thursday, 3 December. The clock is pinned so the date text is the frame's. */
export const FIXED_NOW = new Date(2026, 11, 3, 10, 0, 0);
export const FIXED_DAY = '2026-12-03';

export const FRAMES = {
  windows: { node: '390:23', file: 'figma-390-23-windows-today.png', cropTop: 45, cropBottom: 0 },
  android: {
    node: '390:180',
    file: 'figma-390-180-android-today.png',
    cropTop: 32,
    cropBottom: 18,
  },
  more: { node: '395:2048', file: 'figma-395-2048-android-more.png', cropTop: 32, cropBottom: 18 },
} as const;
export type FrameKey = keyof typeof FRAMES;

/** Effective page size per frame: the frame less its native chrome (window bar, status and gesture areas). */
export const VIEWPORTS = {
  windows: { width: 1120, height: 715 },
  android: { width: 390, height: 794 },
  more: { width: 390, height: 794 },
} as const;

export async function pinClock(page: Page) {
  await page.clock.setFixedTime(FIXED_NOW);
}

/**
 * Certification fixture: exactly the workspace, projects and tasks of the frames, created through
 * the real API in an isolated workspace named "Workspace" (the frame's breadcrumb; a suffix only
 * where the name is not on screen, because names are unique per database). No extra tasks.
 */
export async function seedReference(page: Page, name = 'Workspace') {
  const workspace = await createWorkspace(page, name);
  const ids: Record<string, string> = {};
  for (const name of ['FormiAI', 'AutoFund', 'CoreFoundry', 'Forge']) {
    ids[name] = (await createProject(page, workspace.id, name)).id;
  }
  const task = (project: string, data: Record<string, unknown>) =>
    createFeature(page, workspace.id, ids[project], { kind: 'story', ...data });
  await task('CoreFoundry', { title: 'Revisar integración de paquetes', status: 'in_progress' });
  await task('Forge', { title: 'Validar flujo Android', status: 'in_progress' });
  await task('FormiAI', { title: 'Actualizar documentación', due_date: FIXED_DAY });
  await task('CoreFoundry', { title: 'Revisar pull requests', due_date: FIXED_DAY });
  await page.addInitScript((id) => {
    localStorage.setItem('forge-active-workspace', id);
    // Only the first visit: later reloads keep a theme a test selected through Settings.
    if (!localStorage.getItem('forge-theme')) localStorage.setItem('forge-theme', 'dark');
  }, workspace.id);
  return { workspace, ids };
}

export async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-state="loading"], [aria-busy="true"]')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

export async function capture(page: Page, name: string) {
  if (!EVIDENCE_DIR) return;
  await page.waitForTimeout(300);
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  await page.screenshot({ path: join(EVIDENCE_DIR, `${name}.png`) });
}

/**
 * Reference | implementation side by side, a 50 % overlay and an amplified difference image. Only
 * the native chrome areas of the frame are cropped from the reference; nothing is drawn in the app.
 */
export async function compare(page: Page, frame: FrameKey, name: string) {
  const { file, node, cropTop } = FRAMES[frame];
  await compareFrame(page, join(REFERENCE_DIR, file), node, cropTop, VIEWPORTS[frame], name);
}

export async function compareFrame(
  page: Page,
  reference: string,
  node: string,
  cropTop: number,
  viewport: { width: number; height: number },
  name: string,
) {
  if (!EVIDENCE_DIR) return;
  const { width: w, height: h } = viewport;
  const ref = readFileSync(reference).toString('base64');
  const impl = readFileSync(join(EVIDENCE_DIR, `${name}.png`)).toString('base64');
  const refImg = (extra = '') =>
    `<div style="${extra}width:${w}px;height:${h}px;overflow:hidden;position:relative"><img style="position:absolute;left:0;top:-${cropTop}px" src="data:image/png;base64,${ref}"></div>`;
  const view = await page.context().newPage();
  await view.setViewportSize({ width: w * 2 + 24, height: h + 40 });
  await view.setContent(
    `<body style="margin:0;background:#444;color:#fff;font:12px sans-serif"><div style="display:flex;gap:24px;padding:20px 0 0 0">
      <figure style="margin:0"><figcaption>Figma ${node} (native chrome cropped)</figcaption>${refImg()}</figure>
      <figure style="margin:0"><figcaption>Implementation (Chromium, emulated)</figcaption><img width="${w}" height="${h}" src="data:image/png;base64,${impl}"></figure></div></body>`,
  );
  await view.screenshot({ path: join(EVIDENCE_DIR, `${name}--side-by-side.png`) });
  await view.setViewportSize({ width: w, height: h });
  await view.setContent(
    `<body style="margin:0;background:#000"><div style="position:relative;width:${w}px;height:${h}px">
      <img style="position:absolute;left:0;top:-${cropTop}px" src="data:image/png;base64,${ref}">
      <img style="position:absolute;inset:0;opacity:.5" width="${w}" height="${h}" src="data:image/png;base64,${impl}"></div></body>`,
  );
  await view.screenshot({ path: join(EVIDENCE_DIR, `${name}--overlay-50.png`) });
  await view.setContent(
    `<body style="margin:0;background:#000"><div style="position:relative;width:${w}px;height:${h}px;filter:brightness(4)">
      <img style="position:absolute;left:0;top:-${cropTop}px" src="data:image/png;base64,${ref}">
      <img style="position:absolute;inset:0;mix-blend-mode:difference" width="${w}" height="${h}" src="data:image/png;base64,${impl}"></div></body>`,
  );
  await view.screenshot({ path: join(EVIDENCE_DIR, `${name}--difference.png`) });
  await view.close();
}

export interface Expected {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}
export interface Row {
  element: string;
  expected: Expected;
  observed: { x: number; y: number; w: number; h: number };
  delta: Expected;
  ok: boolean;
}

/** Fixed elements are held to ±1 CSS px. */
export const TOLERANCE = 1;
const r1 = (n: number) => Math.round(n * 10) / 10;

export async function measure(
  rows: Row[],
  element: string,
  target: Locator,
  expected: Expected,
  tolerance = TOLERANCE,
) {
  const box = await target.first().boundingBox();
  if (!box) {
    rows.push({
      element,
      expected,
      observed: { x: NaN, y: NaN, w: NaN, h: NaN },
      delta: {},
      ok: false,
    });
    return;
  }
  const observed = { x: r1(box.x), y: r1(box.y), w: r1(box.width), h: r1(box.height) };
  const delta: Expected = {};
  let ok = true;
  for (const key of ['x', 'y', 'w', 'h'] as const) {
    const want = expected[key];
    if (want === undefined) continue;
    delta[key] = r1(observed[key] - want);
    if (Math.abs(observed[key] - want) > tolerance) ok = false;
  }
  rows.push({ element, expected, observed, delta, ok });
}

export interface TypeRow {
  element: string;
  expected: string;
  observed: string;
  ok: boolean;
}

export async function typography(
  rows: TypeRow[],
  element: string,
  target: Locator,
  size: number,
  weight: number,
) {
  const style = await target.first().evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      family: s.fontFamily,
      size: s.fontSize,
      weight: s.fontWeight,
      lineHeight: s.lineHeight,
      letterSpacing: s.letterSpacing,
    };
  });
  const observed = `${style.family.split(',')[0]} ${style.size}/${style.weight} lh ${style.lineHeight} ls ${style.letterSpacing}`;
  const ok =
    /^"?Inter"?$/.test(style.family.split(',')[0].trim()) &&
    parseFloat(style.size) === size &&
    Number(style.weight) === weight &&
    style.letterSpacing === 'normal';
  rows.push({ element, expected: `Inter ${size}/${weight} ls normal`, observed, ok });
}

/** Faces the page really loaded, from document.fonts, plus the weights in use. */
export async function loadedFonts(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const faces = Array.from(document.fonts)
      .filter((f) => f.status === 'loaded')
      .map((f) => `${f.family} ${f.weight} (${f.style})`);
    const used = new Set<string>();
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
      if (
        !el.childNodes.length ||
        !Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim())
      )
        continue;
      const s = getComputedStyle(el);
      used.add(`${s.fontFamily.split(',')[0]} ${s.fontWeight}`);
    }
    return { faces, used: Array.from(used).sort() };
  });
}

export function writeReport(
  name: string,
  title: string,
  rows: Row[],
  types: TypeRow[],
  extra = '',
) {
  if (!EVIDENCE_DIR) return;
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  const fmt = (e: Expected) =>
    ['x', 'y', 'w', 'h']
      .map((k) => (e[k as keyof Expected] === undefined ? '·' : e[k as keyof Expected]))
      .join(', ');
  const lines = [
    `# ${title}`,
    '',
    'Coordinates are CSS px from the top-left of the effective page (the frame less native chrome). Tolerance ±1 px.',
    '',
    '| Element | Expected x,y,w,h | Observed x,y,w,h | Delta | |',
    '| --- | --- | --- | --- | --- |',
    ...rows.map(
      (r) =>
        `| ${r.element} | ${fmt(r.expected)} | ${fmt(r.observed)} | ${fmt(r.delta)} | ${r.ok ? 'ok' : '**out**'} |`,
    ),
    '',
    '| Text | Expected | Observed | |',
    '| --- | --- | --- | --- |',
    ...types.map(
      (t) => `| ${t.element} | ${t.expected} | ${t.observed} | ${t.ok ? 'ok' : '**differs**'} |`,
    ),
    '',
    extra,
  ];
  writeFileSync(join(EVIDENCE_DIR, `${name}.md`), lines.join('\n'));
  writeFileSync(join(EVIDENCE_DIR, `${name}.json`), JSON.stringify({ rows, types }, null, 2));
}

export interface ContrastRow {
  element: string;
  text: string;
  fg: string;
  bg: string;
  ratio: number;
}

/**
 * Real contrast of what is rendered: every text element's computed colour against the first opaque
 * background behind it (alpha composited), plus control outlines against their surface.
 */
export async function contrastAudit(page: Page, scope: string): Promise<ContrastRow[]> {
  return page.evaluate((root) => {
    const parse = (c: string) => {
      const m = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 1];
      return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 };
    };
    const over = (top: ReturnType<typeof parse>, bottom: ReturnType<typeof parse>) => ({
      r: top.r * top.a + bottom.r * (1 - top.a),
      g: top.g * top.a + bottom.g * (1 - top.a),
      b: top.b * top.a + bottom.b * (1 - top.a),
      a: 1,
    });
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (
      a: { r: number; g: number; b: number },
      b: { r: number; g: number; b: number },
    ) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const backdrop = (el: Element) => {
      const layers: ReturnType<typeof parse>[] = [];
      for (let n: Element | null = el; n; n = n.parentElement) {
        const c = parse(getComputedStyle(n).backgroundColor);
        if (c.a > 0) layers.push(c);
        if (c.a === 1) break;
      }
      let acc = { r: 0, g: 0, b: 0, a: 1 };
      for (const layer of layers.reverse()) acc = over(layer, acc);
      return acc;
    };
    const hex = (c: { r: number; g: number; b: number }) =>
      '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    const out: { element: string; text: string; fg: string; bg: string; ratio: number }[] = [];
    const scopeEl = document.querySelector(root) ?? document.body;
    const seen = new Set<string>();
    for (const el of Array.from(scopeEl.querySelectorAll<HTMLElement>('*'))) {
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      const own = Array.from(el.childNodes).filter(
        (n) => n.nodeType === 3 && n.textContent?.trim(),
      );
      if (own.length === 0) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.opacity === '0') continue;
      const bg = backdrop(el);
      const fg = over(parse(style.color), bg);
      const label = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 28);
      const key = `${label}|${hex(fg)}|${hex(bg)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        element: el.tagName.toLowerCase(),
        text: label,
        fg: hex(fg),
        bg: hex(bg),
        ratio: Math.round(ratio(fg, bg) * 100) / 100,
      });
    }
    // Control outlines: borders of the capture field, the completion circles and the dividers.
    for (const el of Array.from(
      scopeEl.querySelectorAll<HTMLElement>(
        'form[aria-label="Quick capture"], [data-section] li input[type=checkbox] + span, [data-testid="app-sidebar"]',
      ),
    )) {
      const s = getComputedStyle(el);
      const w = parseFloat(s.borderTopWidth);
      if (!w) continue;
      const bg = backdrop(el.parentElement ?? el);
      const fg = over(parse(s.borderTopColor), bg);
      out.push({
        element: 'outline',
        text: (el.getAttribute('aria-label') ?? el.tagName.toLowerCase()).slice(0, 28),
        fg: hex(fg),
        bg: hex(bg),
        ratio: Math.round(ratio(fg, bg) * 100) / 100,
      });
    }
    return out;
  }, scope);
}
