import { expect, test } from '@playwright/test';
import { createFeature, createProject, createWorkspace } from '../support/api';

test('touch capture and bulk organization preserve unselected tasks', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-mobile', 'Uses a touch-enabled viewport');
  const workspace = await createWorkspace(page, 'Touch Inbox');
  const inbox = await createProject(page, workspace.id, 'Inbox');
  await createProject(page, workspace.id, 'Destination');
  const untouched = await createFeature(page, workspace.id, inbox.id, {
    title: 'Leave this alone',
  });
  await createFeature(page, workspace.id, inbox.id, { title: 'Select this too' });
  await page.addInitScript(
    (id) => localStorage.setItem('forge-active-workspace', id),
    workspace.id,
  );
  await page.goto('/inbox');
  await page.getByRole('textbox', { name: 'Capture a task' }).fill('A task with notes');
  await page.getByRole('button', { name: 'New task' }).tap();
  await expect(page).toHaveURL(/\/inbox\/new$/);
  await expect(page.getByLabel('Title')).toHaveValue('A task with notes');
  await page.getByLabel('Notes (optional)').fill('Captured by touch');
  await page.getByRole('button', { name: 'Capture task' }).tap();
  for (const title of ['A task with notes', 'Select this too']) {
    await page.getByRole('button', { name: `Actions for ${title}` }).tap();
    await page.getByRole('menuitem', { name: 'Select to organize' }).tap();
    await expect(page.getByRole('checkbox', { name: `Complete ${title}` })).not.toBeChecked();
  }
  await expect(page.getByTestId('inbox-count')).toHaveText('2 of 3 selected');
  await page.getByRole('button', { name: 'Organize selection' }).tap();
  const dialog = page.getByRole('dialog', { name: 'Organize tasks' });
  await dialog.getByLabel('Project').selectOption({ label: 'Destination' });
  await dialog.getByRole('button', { name: 'Organize' }).tap();
  await expect(page.getByRole('status').filter({ hasText: 'Organized 2 tasks' })).toBeVisible();
  const response = await page.request.get(
    `/api/v1/workspaces/${workspace.id}/projects/${inbox.id}/features`,
  );
  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual([expect.objectContaining(untouched)]);
  await page.reload();
  await expect(page.getByRole('link', { name: 'Leave this alone' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'A task with notes' })).toHaveCount(0);
});
