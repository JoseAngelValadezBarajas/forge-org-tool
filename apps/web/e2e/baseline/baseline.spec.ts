import { expect, test, type Page } from '@playwright/test';
import { pinClock, seedReference, settle, VIEWPORTS } from '../fidelity/support';
import { createFeature, createProject } from '../support/api';

// Visual reference of the app before the design system moves into the repository (ADR-0005).
// Run with `npm run test:e2e:baseline`; the committed images were rendered on Windows.

const THEMES = ['dark', 'light', 'high-contrast'] as const;
const SIZES = { desktop: VIEWPORTS.windows, phone: VIEWPORTS.android };
const HARNESS = '/e2e/baseline/harness/index.html';
// No tolerance. Known noise is documented rather than absorbed (CF-002 certification).
const exact = { maxDiffPixels: 0, threshold: 0, animations: 'disabled', caret: 'hide' } as const;

test.use({
  locale: 'es-MX',
  timezoneId: 'America/Mexico_City',
  // Deterministic rasterization: GPU and partial raster leave one-level noise at rounded corners.
  launchOptions: {
    args: [
      '--disable-lcd-text',
      '--disable-gpu',
      '--disable-partial-raster',
      '--disable-skia-runtime-opts',
    ],
  },
});
test.beforeEach(({ page: _page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'Sets both viewports itself');
});

async function open(page: Page, view: string, theme: string) {
  await page.goto(`${HARNESS}?view=${view}&theme=${theme}`);
  await expect(page.locator(`[data-cf-mode="${theme}"]`)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

for (const theme of THEMES) {
  for (const [size, viewport] of Object.entries(SIZES)) {
    test(`components ${theme} ${size} @visual @baseline`, async ({ page }) => {
      await page.setViewportSize(viewport);
      for (const view of ['actions', 'forms', 'navigation']) {
        await open(page, view, theme);
        await expect(page).toHaveScreenshot(`${view}-${theme}-${size}.png`, {
          ...exact,
          fullPage: true,
        });
      }
    });

    test(`overlays ${theme} ${size} @visual @baseline`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await open(page, 'overlays', theme);
      await page.getByRole('button', { name: 'Tooltip target' }).focus();
      await expect(page.getByRole('tooltip')).toBeVisible();
      await expect(page).toHaveScreenshot(`tooltip-${theme}-${size}.png`, exact);
      await page.getByRole('button', { name: 'Open dialog' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page).toHaveScreenshot(`dialog-${theme}-${size}.png`, exact);
      await page.getByRole('button', { name: 'Menu' }).click();
      await expect(page.getByRole('menu')).toBeVisible();
      await expect(page).toHaveScreenshot(`dialog-menu-${theme}-${size}.png`, exact);
    });
  }
}

test('interaction states @visual @baseline', async ({ page }) => {
  await page.setViewportSize(SIZES.desktop);
  for (const theme of THEMES) {
    await open(page, 'actions', theme);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'primary' })).toBeFocused();
    const row = page.getByRole('region', { name: 'ButtonV2' });
    await expect(row).toHaveScreenshot(`button-focus-${theme}.png`, exact);
    await page.getByRole('button', { name: 'secondary' }).hover();
    await expect(row).toHaveScreenshot(`button-hover-${theme}.png`, exact);
  }
});

// Behaviour, not pixels: it has no @visual tag, so it also runs in CI.
test('DialogV2 and DropdownMenuV2 share one layer stack @baseline', async ({ page }) => {
  await open(page, 'overlays', 'dark');
  const opener = page.getByRole('button', { name: 'Open dialog' });
  await opener.click();
  const trigger = page.getByRole('button', { name: 'Menu' });
  await trigger.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
});

/** Synthetic data so every screen has content; all dates are relative to the pinned clock. */
async function seed(page: Page) {
  const { workspace, ids } = await seedReference(page);
  const inbox = await createProject(page, workspace.id, 'Inbox');
  for (const title of ['Evaluar nuevo componente', 'Mejorar carga inicial'])
    await createFeature(page, workspace.id, inbox.id, { title, kind: 'story' });
  const project = ids.Forge;
  const task = (data: Record<string, unknown>) =>
    createFeature(page, workspace.id, project, { kind: 'story', ...data });
  await task({ title: 'Certificar release', due_date: '2026-12-04' });
  await task({ title: 'Revisar roadmap', due_date: '2026-12-07', status: 'verify' });
  const epic = await page.request.post(
    `/api/v1/workspaces/${workspace.id}/projects/${project}/epics`,
    { data: { title: 'Component Library V2' } },
  );
  expect(epic.status(), await epic.text()).toBe(201);
  const epicId = ((await epic.json()) as { id: string }).id;
  const story = await task({ title: 'Migrar overlays', epic_id: epicId, status: 'in_progress' });
  const scope = `${workspace.id}/${project}`;
  return [
    ['today', '/'],
    ['inbox', '/inbox'],
    ['new-task', '/inbox/new'],
    ['upcoming', '/upcoming'],
    ['projects', '/overview'],
    ['project', `/projects/${scope}`],
    ['planning', `/planning/${scope}`],
    ['board', `/planning/${scope}/board`],
    ['epic', `/planning/${scope}/epics/${epicId}`],
    ['feature', `/planning/${scope}/features/${story.id}`],
    ['transfer', `/transfer/${scope}`],
    ['workspaces', '/workspaces/manage'],
    ['storage', '/settings/storage'],
    ['review', '/review'],
    ['insights', '/insights'],
    ['settings', '/settings'],
  ] as const;
}

/** Work item keys come from random ids; a fixed one keeps the pixels comparable. */
async function fixKeys(page: Page) {
  await page.evaluate(() => {
    // React splits a key across text nodes, so compare the text of elements that hold only text.
    for (const element of document.body.querySelectorAll('*')) {
      if ([...element.childNodes].some((node) => node.nodeType !== Node.TEXT_NODE)) continue;
      const text = element.textContent ?? '';
      const fixed = text.replace(/\b(US|BUG)-[0-9A-F]{8}\b/g, '$1-00000000');
      if (fixed !== text) element.textContent = fixed;
    }
  });
}

/**
 * Opens a screen and refuses to certify an error or unknown route. Nothing is retried: a dropped
 * connection fails the run (docs/evidence/cf-002/f0-certification.md).
 */
async function visit(page: Page, route: string) {
  await page.goto(route);
  await settle(page);
  await expect(page.getByRole('heading').first()).toBeVisible();
  await expect(page.getByText(/Page not found|Failed to fetch/)).toHaveCount(0);
}

test('application screens @visual @baseline', async ({ page }) => {
  test.setTimeout(600_000);
  await pinClock(page);
  const screens = await seed(page);
  for (const theme of THEMES) {
    await page.setViewportSize(SIZES.desktop);
    await page.goto('/settings');
    await page.getByRole('button', { name: /Appearance/ }).click();
    await page.getByRole('combobox', { name: 'Theme' }).selectOption(theme);
    await page.keyboard.press('Escape');
    for (const [size, viewport] of Object.entries(SIZES)) {
      await page.setViewportSize(viewport);
      for (const [name, route] of screens) {
        await visit(page, route);
        await expect(page.locator('html')).toHaveAttribute('data-cf-theme-mode', theme);
        await fixKeys(page);
        await expect.soft(page).toHaveScreenshot(`app-${name}-${theme}-${size}.png`, exact);
      }
    }
    // The product's own overlays: the DropdownMenuV2 and the DialogV2 as features compose them.
    await page.setViewportSize(SIZES.desktop);
    await visit(page, '/inbox');
    await page.getByRole('button', { name: /^Workspace: / }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect.soft(page).toHaveScreenshot(`app-workspace-menu-${theme}.png`, exact);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Organize all tasks' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await settle(page);
    await expect.soft(page).toHaveScreenshot(`app-organize-dialog-${theme}.png`, exact);
    await page.keyboard.press('Escape');
  }
});
