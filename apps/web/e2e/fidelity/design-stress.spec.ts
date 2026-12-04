import { expect, test, type Page } from '@playwright/test';
import { createFeature, createProject, createWorkspace } from '../support/api';
import { capture, pinClock, settle, VIEWPORTS } from './support';

// DESIGN-DRIVEN-002: stress scenarios, kept apart from the pixel-reference fixture. They prove the
// slice survives content the frames do not show: undated, future and overdue work, many projects,
// long names, enlarged text and an empty workspace. No task is hidden to look like the frame.

test.use({ locale: 'es-MX', timezoneId: 'America/Mexico_City' });
test.use({ launchOptions: { args: ['--disable-lcd-text'] } });

const LONG =
  'Revisar la integración completa de los paquetes publicados, incluyendo la documentación de migración y los ejemplos de consumo externo';

async function seedStress(page: Page, name: string) {
  const workspace = await createWorkspace(page, name);
  const names = [
    'FormiAI',
    'AutoFund',
    'CoreFoundry',
    'Forge',
    'Proyecto con un nombre muy largo que no cabe',
    'Atlas',
    'Borealis',
    'Cobalto',
    'Delta',
    'Eclipse',
    'Fenix',
    'Gaia',
  ];
  const ids: string[] = [];
  for (const n of names) ids.push((await createProject(page, workspace.id, n)).id);
  const task = (i: number, data: Record<string, unknown>) =>
    createFeature(page, workspace.id, ids[i], { kind: 'story', ...data });
  await task(0, { title: LONG, status: 'in_progress' });
  await task(4, { title: 'Tarea en un proyecto de nombre largo', status: 'in_progress' });
  await task(1, { title: 'Vencida hace seis días', due_date: '2026-11-27' });
  await task(2, { title: 'Para hoy', due_date: '2026-12-03' });
  await task(3, { title: 'En los próximos siete días', due_date: '2026-12-08' });
  await task(5, { title: 'Más adelante', due_date: '2027-02-10' });
  await task(6, { title: 'Sin fecha' });
  await task(0, { title: 'Un error visible', kind: 'bug' });
  await page.addInitScript((id) => {
    localStorage.setItem('forge-active-workspace', id);
    localStorage.setItem('forge-theme', 'dark');
  }, workspace.id);
}

async function noSidewaysScroll(page: Page, where: string) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `${where}: page scrolls sideways`).toBeLessThanOrEqual(0);
}

async function scaleText(page: Page, factor: number) {
  await page.evaluate((f) => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('body *'));
    const sizes = els.map((el) => parseFloat(getComputedStyle(el).fontSize));
    els.forEach((el, i) => el.style.setProperty('font-size', `${sizes[i] * f}px`, 'important'));
    window.dispatchEvent(new Event('resize'));
  }, factor);
}

test.describe('design stress @fidelity', () => {
  test.beforeEach(({ page }, info) => {
    void page;
    test.skip(info.project.name !== 'chromium-desktop', 'viewports are set explicitly');
  });

  test('STRESS-WIN undated, future, overdue work, many projects and long names (Windows)', async ({
    page,
  }) => {
    await pinClock(page);
    await seedStress(page, 'Stress Windows');
    await page.setViewportSize(VIEWPORTS.windows);
    await page.goto('/');
    await settle(page);
    const main = page.getByRole('main');
    for (const section of ['overdue', 'progress', 'today', 'week', 'later', 'nodate']) {
      await expect(main.locator(`[data-section="${section}"]`), `section ${section}`).toBeVisible();
    }
    await noSidewaysScroll(page, 'Windows stress');
    // Long titles truncate inside their row; the row keeps its height and the actions stay in view.
    const long = main.getByRole('link', { name: LONG });
    const row = long.locator('xpath=ancestor::li');
    expect((await row.boundingBox())?.height).toBe(60);
    const trigger = row.getByRole('button', { name: /^Actions for/ });
    const box = await trigger.boundingBox();
    expect(box && box.x + box.width <= 1120 + 12).toBe(true);
    expect(await long.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    // Twelve projects: Settings stays reachable and the sidebar does not push the page sideways.
    const sidebar = page.getByTestId('app-sidebar');
    await sidebar.getByRole('link', { name: 'Settings' }).scrollIntoViewIfNeeded();
    await expect(sidebar.getByRole('link', { name: 'Settings' })).toBeVisible();
    await capture(page, 'stress-windows-today');
    // Enlarged text.
    await scaleText(page, 1.5);
    await noSidewaysScroll(page, 'Windows stress at 1.5x text');
    await capture(page, 'stress-windows-today-text-1.5x');
  });

  test('STRESS-ANDROID the same content on a phone, at 1x, 1.5x and 2x text and 320 px', async ({
    page,
  }) => {
    await pinClock(page);
    await seedStress(page, 'Stress Android');
    await page.setViewportSize(VIEWPORTS.android);
    await page.goto('/');
    await settle(page);
    await noSidewaysScroll(page, 'phone stress');
    await capture(page, 'stress-android-today');
    // Touch targets of the slice stay at least 44 px.
    const targets = [
      page.getByRole('button', { name: 'New task' }),
      page.getByRole('button', { name: 'Add task' }),
      page.getByRole('main').getByRole('checkbox').first(),
      page
        .getByRole('main')
        .getByRole('button', { name: /^Actions for/ })
        .first(),
    ];
    for (const target of targets) {
      const b = await target.boundingBox();
      expect(b && b.width >= 44 && b.height >= 44, `touch target ${JSON.stringify(b)}`).toBe(true);
    }
    for (const [width, scale] of [
      [390, 1.5],
      [390, 2],
      [320, 1],
      [320, 2],
    ] as const) {
      await page.setViewportSize({ width, height: 740 });
      await page.reload();
      await settle(page);
      await scaleText(page, scale);
      await noSidewaysScroll(page, `${width}px x${scale}`);
      const bar = page.getByTestId('bottom-navigation');
      await expect(bar).toHaveAttribute('data-destinations', /^[345]$/);
      await capture(page, `stress-android-${width}-text-${scale}x`);
    }
    await page.setViewportSize(VIEWPORTS.android);
    await page.goto('/more');
    await settle(page);
    await noSidewaysScroll(page, 'More stress');
  });

  test('STRESS-EMPTY an empty workspace shows the sober empty state on both form factors', async ({
    page,
  }) => {
    await pinClock(page);
    const workspace = await createWorkspace(page, 'Stress Empty');
    await createProject(page, workspace.id, 'Inbox');
    await page.addInitScript(
      (id) => localStorage.setItem('forge-active-workspace', id),
      workspace.id,
    );
    for (const [name, size] of [
      ['windows', VIEWPORTS.windows],
      ['android', VIEWPORTS.android],
    ] as const) {
      await page.setViewportSize(size);
      await page.goto('/');
      await settle(page);
      await expect(page.getByText(/Nothing to do yet/)).toBeVisible();
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('Today');
      await expect(page.getByRole('alert')).toHaveCount(0);
      await noSidewaysScroll(page, `empty ${name}`);
      await capture(page, `stress-empty-${name}`);
    }
  });
});
