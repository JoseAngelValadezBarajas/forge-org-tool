import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createWorkspaceWithProject } from '../support/api';

test('PA-A11Y-01 shell themes, keyboard command navigation, focus restoration and WCAG scan', async ({
  page,
}) => {
  const suffix = `${test.info().project.name}-${Date.now()}`;
  const mobile = test.info().project.name === 'chromium-mobile';
  const { workspace, project } = await createWorkspaceWithProject(page, {
    workspace: `A11y ${suffix}`,
    project: `Accessible project ${suffix}`,
  });

  // Phones keep Appearance in More (the header is brand, workspace and search); desktop in the topbar.
  await page.goto(mobile ? '/more' : '/');
  const appearance = mobile
    ? page.getByRole('combobox', { name: 'Theme' })
    : page.getByRole('banner', { name: 'Application controls' }).getByRole('combobox', {
        name: 'Appearance',
      });
  await expect(page.getByRole('combobox', { name: mobile ? 'Theme' : 'Appearance' })).toHaveCount(
    1,
  );
  for (const theme of ['dark', 'light', 'system']) {
    await appearance.selectOption(theme);
    await expect(page.locator('[data-testid="application-shell"]')).toHaveAttribute(
      'data-theme',
      theme === 'system' ? /dark|light/ : theme,
    );
  }
  await appearance.selectOption('light');
  await page.reload();
  await expect(appearance).toHaveValue('light');
  await page.goto(`/planning/${workspace.id}/${project.id}`);

  const openPalette = mobile
    ? page.getByRole('banner', { name: 'Workspace controls' }).getByRole('button', {
        name: 'Search',
      })
    : page.getByTestId('app-topbar').getByRole('button', { name: /^Search/ });
  if (mobile) {
    const workspaceBox = await page.getByRole('button', { name: /^Workspace:/ }).boundingBox();
    const paletteBox = await openPalette.boundingBox();
    expect(workspaceBox).not.toBeNull();
    expect(paletteBox).not.toBeNull();
    expect(workspaceBox!.x + workspaceBox!.width).toBeLessThanOrEqual(paletteBox!.x);
  }
  await openPalette.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Command palette' });
  await expect(dialog).toBeVisible();
  const commandSearch = page.getByRole('searchbox', { name: 'Search commands' });
  await expect(commandSearch).toBeFocused();
  await commandSearch.fill('Planning');
  const paletteScan = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(paletteScan.violations, JSON.stringify(paletteScan.violations, null, 2)).toEqual([]);
  await expect(dialog.getByRole('button', { name: 'Go to Planning' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(openPalette).toBeFocused();

  await openPalette.click();
  await page.getByRole('searchbox', { name: 'Search commands' }).fill('Planning');
  await page.getByRole('button', { name: 'Go to Planning' }).click();
  await expect(page).toHaveURL(`/planning/${workspace.id}/${project.id}`);
  await expect(page.getByTestId('project-board-title')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Project Board', exact: true })).toBeVisible();
  const pageScan = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(pageScan.violations, JSON.stringify(pageScan.violations, null, 2)).toEqual([]);
});
