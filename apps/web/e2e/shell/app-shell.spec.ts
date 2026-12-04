import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { createFeature, createWorkspaceWithProject } from '../support/api';

// Forge 0.2.0 adaptive shell. These run in Chromium with emulated viewports: they prove layout
// and behaviour in a browser, not on Windows WebView2 or an Android WebView.

const EVIDENCE_DIR = process.env.FORGE_EVIDENCE_DIR;
async function evidence(page: Page, name: string) {
  if (!EVIDENCE_DIR) return;
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-state="loading"], [aria-busy="true"]')).toHaveCount(0);
  mkdirSync(EVIDENCE_DIR, { recursive: true });
  await page.screenshot({ path: join(EVIDENCE_DIR, `${name}.png`) });
}

async function seed(page: Page) {
  const suffix = Date.now();
  const { workspace, project } = await createWorkspaceWithProject(page, {
    workspace: `Shell ${suffix}`,
    project: `Shell project ${suffix}`,
  });
  await createFeature(page, workspace.id, project.id, {
    title: 'Write the release notes',
    kind: 'story',
    due_date: new Date().toISOString().slice(0, 10),
  });
  await page.addInitScript(
    (id) => localStorage.setItem('forge-active-workspace', id),
    workspace.id,
  );
  return { workspace, project };
}

/** Emulates the user's text size: every rendered font grows by `scale`, like system font scaling. */
async function scaleText(page: Page, scale: number) {
  if (scale === 1) return;
  await page.evaluate((factor) => {
    // Read every size first: children inherit from their parents, so scaling while reading
    // would compound (1.5 x 1.5).
    const elements = Array.from(document.querySelectorAll<HTMLElement>('body *'));
    const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
    elements.forEach((element, index) =>
      element.style.setProperty('font-size', `${sizes[index] * factor}px`, 'important'),
    );
  }, scale);
  // The bar re-measures on resize.
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
}

const MOBILE_WIDTHS = [320, 360, 375, 390];
const SCALES = [1, 1.5, 2];

test('PA-SHELL-03 bottom navigation fits phone widths and text scaling without overflow @responsive', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'viewports are set explicitly below');
  test.setTimeout(180_000);
  await seed(page);
  const report: string[] = [];

  for (const width of MOBILE_WIDTHS) {
    for (const scale of SCALES) {
      await page.setViewportSize({ width, height: 740 });
      await page.goto('/');
      const bar = page.getByTestId('bottom-navigation');
      await expect(bar).toBeVisible();
      await scaleText(page, scale);
      await expect(bar).toHaveAttribute('data-destinations', /^[45]$/);

      const result = await page.evaluate(() => {
        const nav = document.querySelector<HTMLElement>('[data-testid="bottom-navigation"]')!;
        const navBox = nav.getBoundingClientRect();
        const items = Array.from(nav.children) as HTMLElement[];
        return {
          count: nav.dataset.destinations,
          pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          items: items.map((item) => {
            const box = item.getBoundingClientRect();
            const label = item.lastElementChild as HTMLElement;
            return {
              text: label.textContent,
              width: box.width,
              height: box.height,
              inside: box.left >= navBox.left - 0.5 && box.right <= navBox.right + 0.5,
              // More rendered lines than words means a word was broken in the middle.
              brokenWord: (() => {
                const range = document.createRange();
                range.selectNodeContents(label);
                const lines = new Set(
                  Array.from(range.getClientRects()).map((rect) => Math.round(rect.top)),
                ).size;
                return lines > (label.textContent ?? '').trim().split(/\s+/).length;
              })(),
            };
          }),
        };
      });
      const where = `${width}px x${scale}`;
      expect(result.pageOverflow, `${where}: page scrolls sideways`).toBe(false);
      for (const item of result.items) {
        expect(item.inside, `${where}: ${item.text} outside the bar`).toBe(true);
        expect(item.height, `${where}: ${item.text} touch height`).toBeGreaterThanOrEqual(44);
        expect(item.width, `${where}: ${item.text} touch width`).toBeGreaterThanOrEqual(44);
      }
      const broken = result.items.filter((item) => item.brokenWord).map((item) => item.text);
      // Known limit: at 320 px with 2x text even four cells are about 80 px, so "Projects" breaks.
      // Nothing overflows and every target stays 44 px; text scaling is never limited.
      if (width === 320 && scale === 2) expect(broken, where).toEqual(['Projects']);
      else expect(broken, `${where}: words broken mid-word`).toEqual([]);
      report.push(`${where}: ${result.count} destinations`);
    }
  }
  // At the default text size a 390 px phone shows all five; at 2x text it shows four.
  expect(report).toContain('390px x1: 5 destinations');
  expect(report).toContain('390px x2: 4 destinations');
  test.info().annotations.push({ type: 'destinations', description: report.join('; ') });
});

test('PA-SHELL-04 four destinations move Upcoming into More, and More reaches every secondary destination', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'viewports are set explicitly below');
  await seed(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await scaleText(page, 2);
  const bar = page.getByTestId('bottom-navigation');
  await expect(bar).toHaveAttribute('data-destinations', '4');
  await expect(bar.getByRole('link', { name: 'Upcoming' })).toHaveCount(0);
  await evidence(page, 'phone-emulated-today-4-destinations-text-2x');

  await bar.getByRole('link', { name: 'More' }).click();
  await expect(page).toHaveURL(/\/more$/);
  const more = page.getByTestId('more-view');
  await expect(more.getByRole('link', { name: /^Upcoming/ })).toBeVisible();
  await expect(more.getByRole('link', { name: /^Review/ })).toBeVisible();
  await expect(more.getByRole('link', { name: /^Settings/ })).toBeVisible();
  await expect(more.getByRole('link', { name: /Local DB/ })).toHaveAttribute(
    'href',
    '/settings/storage',
  );
  await expect(more.getByRole('link', { name: /Insights/ })).toHaveCount(0);
  await expect(bar.getByRole('link', { name: 'More' })).toHaveAttribute('aria-current', 'page');
  await evidence(page, 'phone-emulated-more-4-destinations-text-2x');

  await more.getByRole('link', { name: /^Upcoming/ }).click();
  await expect(page).toHaveURL(/\/\?view=upcoming$/);
  // Upcoming is not in the bar, so More stays current.
  await expect(bar.getByRole('link', { name: 'More' })).toHaveAttribute('aria-current', 'page');
  // Back returns to More, as the Android back button does.
  await page.goBack();
  await expect(page).toHaveURL(/\/more$/);
});

test('PA-SHELL-05 phone shell: five destinations, deep links, Inbox and Projects @smoke', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-mobile', 'phone project only');
  const { workspace, project } = await seed(page);
  await page.goto('/');
  const bar = page.getByTestId('bottom-navigation');
  await expect(bar).toHaveAttribute('data-destinations', '5');
  await expect(bar.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
  await evidence(page, 'phone-emulated-today-390');

  await bar.getByRole('link', { name: 'Inbox' }).click();
  await expect(page).toHaveURL(/\/\?view=unorganized$/);
  await expect(bar.getByRole('link', { name: 'Inbox' })).toHaveAttribute('aria-current', 'page');

  await bar.getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/\/overview$/);

  // A deep link keeps Projects current.
  await page.goto(`/planning/${workspace.id}/${project.id}`);
  await expect(bar.getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
  await bar.getByRole('link', { name: 'More' }).click();
  await evidence(page, 'phone-emulated-more-390');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('PA-SHELL-06 desktop shell: destinations, Ctrl+K, collapse and the disabled Insights', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'desktop project only');
  const { workspace, project } = await seed(page);
  await page.setViewportSize({ width: 1120, height: 760 });
  await page.goto('/');
  const sidebar = page.getByTestId('app-sidebar');
  const primary = sidebar.getByRole('navigation', { name: 'Primary navigation' });
  await expect(primary.getByRole('link', { name: 'Today' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(sidebar.getByRole('link', { name: project.name })).toBeVisible();
  await evidence(page, 'chromium-desktop-today-expanded');

  // Insights has no page yet: it is announced as unavailable and cannot navigate.
  const insights = primary.getByRole('link', { name: /Insights/ });
  await expect(insights).toHaveAttribute('aria-disabled', 'true');
  await expect(insights).not.toHaveAttribute('href');
  await insights.click({ force: true });
  await expect(page).toHaveURL(/\/$/);

  await primary.getByRole('link', { name: 'Review' }).click();
  await expect(page).toHaveURL(/\/\?view=verify$/);
  await expect(primary.getByRole('link', { name: 'Review' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(primary.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current');

  await page.keyboard.press('Control+k');
  const palette = page.getByRole('dialog');
  await expect(palette).toBeVisible();
  await palette.getByRole('button', { name: 'Go to Upcoming' }).click();
  await expect(page).toHaveURL(/\/\?view=upcoming$/);

  await sidebar.getByTestId('sidebar-toggle').click();
  await expect(page.getByTestId('app-shell-grid')).toHaveAttribute(
    'data-sidebar-collapsed',
    'true',
  );
  // Names survive the collapse.
  await expect(primary.getByRole('link', { name: 'Upcoming' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(sidebar.getByRole('link', { name: project.name })).toBeVisible();
  await evidence(page, 'chromium-desktop-today-collapsed');
  await sidebar.getByTestId('sidebar-toggle').click();

  // Keyboard: Tab reaches every enabled destination in order and shows a focus ring.
  await page.goto('/');
  await primary.getByRole('link', { name: 'Today' }).focus();
  await page.keyboard.press('Tab');
  await expect(primary.getByRole('link', { name: 'Inbox' })).toBeFocused();
  const outline = await primary
    .getByRole('link', { name: 'Inbox' })
    .evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(outline).not.toBe('none');

  await page.goto(`/planning/${workspace.id}/${project.id}`);
  await expect(primary.getByRole('link', { name: 'Projects' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

for (const theme of ['light', 'high-contrast'] as const) {
  test(`PA-SHELL-07 shell renders in ${theme}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium-desktop', 'desktop project only');
    await seed(page);
    await page.addInitScript((value) => localStorage.setItem('forge-theme', value), theme);
    await page.setViewportSize({ width: 1120, height: 760 });
    await page.goto('/');
    await expect(page.getByTestId('app-sidebar')).toBeVisible();
    await evidence(page, `chromium-desktop-today-${theme}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/more');
    await expect(page.getByTestId('more-view')).toBeVisible();
    await evidence(page, `phone-emulated-more-${theme}`);
  });
}
