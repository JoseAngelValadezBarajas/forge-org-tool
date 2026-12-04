import { expect, test } from '@playwright/test';
import { createWorkspaceWithProject } from '../support/api';

test('PA-SHELL-02 collapsible sidebar preserves navigation and viewport geometry', async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === 'chromium-mobile',
    'The desktop sidebar is hidden on mobile.',
  );

  const suffix = `${testInfo.project.name}-${Date.now()}`;
  const { workspace, project } = await createWorkspaceWithProject(page, {
    workspace: `Sidebar ${suffix}`,
    project: `Compact project ${suffix}`,
  });

  await page.goto(`/planning/${workspace.id}/${project.id}`);
  const sidebar = page.getByTestId('app-sidebar');
  const grid = page.getByTestId('app-shell-grid');
  const toggle = page.getByTestId('sidebar-toggle');
  const projectNavigation = page.getByRole('navigation', { name: 'Project navigation' });
  const projectLink = projectNavigation.getByRole('link', { name: project.name });

  await expect(toggle).toHaveAccessibleName('Collapse sidebar');
  await expect(projectLink).toHaveAttribute('aria-current', 'page');
  const expandedBox = await sidebar.boundingBox();
  expect(expandedBox).not.toBeNull();
  expect(expandedBox!.width).toBe(224);

  await toggle.click();

  await expect(toggle).toHaveAccessibleName('Expand sidebar');
  await expect(grid).toHaveAttribute('data-sidebar-collapsed', 'true');
  await expect(projectLink).toHaveAttribute('aria-current', 'page');
  await expect(projectLink.locator('[data-icon="Folder"]')).toBeVisible();
  // Collapsed items keep their visible label in the DOM, visually hidden, so names survive.
  const projectsDestination = page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Projects' });
  const projectsLabel = projectsDestination.locator('span').last();
  await expect(projectsLabel).toHaveCSS('position', 'absolute');
  await expect(projectsLabel).toHaveCSS('width', '1px');
  await expect(projectsLabel).toHaveCSS('clip', 'rect(0px, 0px, 0px, 0px)');
  await expect(projectLink.locator('span').last()).toHaveCSS('clip', 'rect(0px, 0px, 0px, 0px)');
  await expect(projectNavigation.getByRole('button', { name: 'New project' })).toBeVisible();
  const collapsedBox = await sidebar.boundingBox();
  expect(collapsedBox).not.toBeNull();
  expect(collapsedBox!.width).toBe(72);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.reload();
  await expect(page.getByTestId('sidebar-toggle')).toHaveAccessibleName('Expand sidebar');
  await expect(grid).toHaveAttribute('data-sidebar-collapsed', 'true');
});
