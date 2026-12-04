import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { createFeature, createWorkspaceWithProject } from '../support/api';

// DESIGN-FIDELITY-001. Figma `r10szKLgiIPVi2NBmbjTpm` is the visual source of truth; the method is
// docs/quality/design-fidelity-gate.md. These run in Chromium with emulated viewports and are NOT
// WebView2 or Android evidence. They assert geometry and colour tokens of key elements and, when
// FORGE_EVIDENCE_DIR is set, write implementation screenshots plus side-by-side and overlay
// comparisons against the stored Figma renders. Baselines are never regenerated here.

const here = dirname(fileURLToPath(import.meta.url));
const REFERENCE_DIR = join(here, '../../../../docs/evidence/design-fidelity-001/reference');
const EVIDENCE_DIR = process.env.FORGE_EVIDENCE_DIR;

const FRAMES = {
  windows: { node: '390:23', file: 'figma-390-23-windows-today.png' },
  android: { node: '390:180', file: 'figma-390-180-android-today.png' },
  more: { node: '395:2048', file: 'figma-395-2048-android-more.png' },
} as const;

async function seed(page: Page) {
  const suffix = Date.now();
  const { workspace, project } = await createWorkspaceWithProject(page, {
    workspace: `Fidelity ${suffix}`,
    project: `Fidelity project ${suffix}`,
  });
  await createFeature(page, workspace.id, project.id, {
    title: 'Write the release notes',
    kind: 'story',
    due_date: new Date().toISOString().slice(0, 10),
  });
  await page.addInitScript((id) => {
    localStorage.setItem('forge-active-workspace', id);
    localStorage.setItem('forge-theme', 'dark');
  }, workspace.id);
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-state="loading"], [aria-busy="true"]')).toHaveCount(0);
}

async function capture(page: Page, name: string) {
  if (!EVIDENCE_DIR) return;
  await page.waitForTimeout(300); // let the 120 ms selection transition finish
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  await page.screenshot({ path: join(EVIDENCE_DIR, `${name}.png`) });
}

/** Reference | implementation side by side, and a difference overlay, rendered as one PNG each. */
async function compare(page: Page, frame: keyof typeof FRAMES, name: string, w: number, h: number) {
  if (!EVIDENCE_DIR) return;
  const ref = readFileSync(join(REFERENCE_DIR, FRAMES[frame].file)).toString('base64');
  const impl = readFileSync(join(EVIDENCE_DIR, `${name}.png`)).toString('base64');
  const view = await page.context().newPage();
  await view.setViewportSize({ width: w * 2 + 24, height: h + 40 });
  await view.setContent(
    `<body style="margin:0;background:#444;color:#fff;font:12px sans-serif">
      <div style="display:flex;gap:24px;padding:20px 0 0 0">
        <figure style="margin:0"><figcaption>Figma ${FRAMES[frame].node}</figcaption><img width="${w}" height="${h}" src="data:image/png;base64,${ref}"></figure>
        <figure style="margin:0"><figcaption>Implementation (Chromium, emulated)</figcaption><img width="${w}" height="${h}" src="data:image/png;base64,${impl}"></figure>
      </div></body>`,
  );
  await view.screenshot({ path: join(EVIDENCE_DIR, `${name}--side-by-side.png`) });
  await view.setViewportSize({ width: w, height: h });
  await view.setContent(
    `<body style="margin:0;background:#000"><div style="position:relative;width:${w}px;height:${h}px">
      <img style="position:absolute;inset:0" width="${w}" height="${h}" src="data:image/png;base64,${ref}">
      <img style="position:absolute;inset:0;mix-blend-mode:difference" width="${w}" height="${h}" src="data:image/png;base64,${impl}">
    </div></body>`,
  );
  await view.screenshot({ path: join(EVIDENCE_DIR, `${name}--overlay-difference.png`) });
  await view.close();
}

const px = (value: string) => parseFloat(value);

test.describe('design fidelity @fidelity', () => {
  test.beforeEach(({ page }, info) => {
    void page;
    test.skip(info.project.name !== 'chromium-desktop', 'viewports are set explicitly');
  });

  test('FID-WIN Windows shell geometry and tokens (Figma 390:23, 1120x760)', async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width: 1120, height: 760 });
    await page.goto('/');
    await settle(page);
    const sidebar = page.getByTestId('app-sidebar');
    const primary = sidebar.getByRole('navigation', { name: 'Primary navigation' });

    const box = await sidebar.boundingBox();
    expect(box?.width, 'sidebar width').toBe(224);

    const today = primary.getByRole('link', { name: 'Today' });
    const inbox = primary.getByRole('link', { name: 'Inbox' });
    const todayStyle = await today.evaluate((el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        height: r.height,
        radius: s.borderTopLeftRadius,
        bg: s.backgroundColor,
        color: s.color,
      };
    });
    expect(todayStyle.height, 'item height').toBe(37);
    expect(px(todayStyle.radius), 'item radius').toBe(6);
    // Subtle copper tint, not a saturated fill: #30261e, label copper #d8874d.
    expect(todayStyle.bg).toBe('rgb(48, 38, 30)');
    expect(todayStyle.color).toBe('rgb(216, 135, 77)');
    const inboxColor = await inbox.evaluate((el) => getComputedStyle(el).color);
    expect(inboxColor, 'inactive label is muted').toBe('rgb(158, 165, 173)');

    // WORKSPACE and PROJECTS stay separate groups.
    await expect(primary.getByRole('heading', { name: 'Workspace' })).toBeVisible();
    await expect(sidebar.getByRole('navigation', { name: 'Project navigation' })).toBeVisible();
    // The storage footer keeps the real provider.
    await expect(sidebar.getByRole('button', { name: /Storage providers: / })).toBeVisible();

    await capture(page, 'chromium-windows-today-1120x760');
    await compare(page, 'windows', 'chromium-windows-today-1120x760', 1120, 760);

    await sidebar.getByTestId('sidebar-toggle').click();
    await expect(page.getByTestId('app-shell-grid')).toHaveAttribute(
      'data-sidebar-collapsed',
      'true',
    );
    expect((await sidebar.boundingBox())?.width).toBe(72);
    await capture(page, 'chromium-windows-today-collapsed');
  });

  test('FID-ANDROID Android shell and More geometry (Figma 390:180, 395:2048, 390x844)', async ({
    page,
  }) => {
    await seed(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await settle(page);
    const header = page.getByRole('banner', { name: 'Workspace controls' });
    await expect(header.getByRole('link', { name: /FORGE/ })).toContainText('FORGE');
    await expect(header.getByRole('button', { name: /^Workspace:/ })).toBeVisible();
    const bar = page.getByTestId('bottom-navigation');
    await expect(bar).toHaveAttribute('data-destinations', '5');
    const items = await bar.evaluate((nav) =>
      Array.from(nav.children).map((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return {
          w: r.width,
          h: r.height,
          bg: s.backgroundColor,
          color: s.color,
          radius: s.borderTopLeftRadius,
        };
      }),
    );
    for (const item of items) {
      expect(item.h, 'bottom item height').toBe(56);
      expect(item.w, 'bottom item width').toBeCloseTo(70, 0);
    }
    expect(items[0].bg, 'active cell is the subtle copper tint').toBe('rgb(48, 38, 30)');
    for (const item of items.slice(1))
      expect(item.color, 'inactive cell is muted').toBe('rgb(158, 165, 173)');
    await capture(page, 'chromium-android-today-390x844');
    await compare(page, 'android', 'chromium-android-today-390x844', 390, 844);

    await bar.getByRole('link', { name: 'More' }).click();
    const more = page.getByTestId('more-view');
    await expect(more).toBeVisible();
    await settle(page);
    const row = more.getByRole('link', { name: /^Review/ });
    expect(
      await row.evaluate((el) => el.closest('li')!.getBoundingClientRect().height),
    ).toBeLessThanOrEqual(56);
    await capture(page, 'chromium-android-more-390x844');
    await compare(page, 'more', 'chromium-android-more-390x844', 390, 844);
  });

  test('FID-A11Y reduced navigation at 320 px with enlarged text, Light and High contrast', async ({
    page,
  }) => {
    await seed(page);
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/');
    await settle(page);
    await page.evaluate(() => {
      const els = Array.from(document.querySelectorAll<HTMLElement>('body *'));
      const sizes = els.map((el) => parseFloat(getComputedStyle(el).fontSize));
      els.forEach((el, i) => el.style.setProperty('font-size', `${sizes[i] * 2}px`, 'important'));
      window.dispatchEvent(new Event('resize'));
    });
    const bar = page.getByTestId('bottom-navigation');
    await expect(bar).toHaveAttribute('data-destinations', '3');
    await capture(page, 'chromium-android-320-text-2x-three-destinations');

    for (const mode of ['light', 'high-contrast'] as const) {
      await page.evaluate((m) => localStorage.setItem('forge-theme', m), mode);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.reload();
      await settle(page);
      await capture(page, `chromium-android-today-${mode}`);
      await page.setViewportSize({ width: 1120, height: 760 });
      await settle(page);
      await capture(page, `chromium-windows-today-${mode}`);
    }
  });
});
