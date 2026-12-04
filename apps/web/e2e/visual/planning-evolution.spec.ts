import { expect, test } from '@playwright/test';
import { createFeature, createProject, createWorkspace } from '../support/api';

test('Projects shows persisted progress and opens Project Overview', async ({ page }, info) => {
  const workspace = await createWorkspace(page, `Planning evolution ${info.project.name}`);
  await createProject(page, workspace.id, 'Inbox');
  const project = await createProject(page, workspace.id, 'CoreFoundry');
  const item = await createFeature(page, workspace.id, project.id, {
    title: 'Certify package',
    kind: 'story',
  });
  const response = await page.request.patch(
    `/api/v1/workspaces/${workspace.id}/projects/${project.id}/features/${item.id}`,
    { data: { status: 'done' } },
  );
  expect(response.ok()).toBeTruthy();
  await page.addInitScript(
    (id) => localStorage.setItem('forge-active-workspace', id),
    workspace.id,
  );
  await page.goto('/overview');
  await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
  const card = page.getByRole('article', { name: 'CoreFoundry' });
  await expect(card.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  await expect(page.getByRole('article', { name: 'Inbox' })).toHaveCount(0);
  await card.getByRole('link', { name: 'CoreFoundry' }).click();
  await expect(page).toHaveURL(`/projects/${workspace.id}/${project.id}`);
});

test('Inbox → Epic → Board → existing detail persists in the same project', async ({
  page,
}, info) => {
  const mobile = info.project.name === 'chromium-mobile';
  const workspace = await createWorkspace(page, `Planning workflow ${info.project.name}`);
  await createProject(page, workspace.id, 'Inbox');
  await page.addInitScript(
    (id) => localStorage.setItem('forge-active-workspace', id),
    workspace.id,
  );
  await page.goto('/inbox');
  const capture = page.getByRole('textbox', { name: 'Capture a task' });
  await capture.fill('Revisar flujo de planificación');
  await capture.press('Enter');
  await expect(page.getByRole('link', { name: 'Revisar flujo de planificación' })).toBeVisible();

  await page.goto('/overview');
  await page.getByRole('main').getByRole('button', { name: 'New project' }).click();
  await page.getByRole('textbox', { name: 'Project name' }).fill('Atlas');
  await page.getByRole('button', { name: 'Create project' }).click();
  await page.getByRole('article', { name: 'Atlas' }).getByRole('link').click();
  const overview = new URL(page.url()).pathname;
  await expect(page.getByRole('heading', { name: 'Atlas' })).toBeVisible();
  await page.getByRole('button', { name: 'New Epic' }).click();
  await page.getByRole('textbox', { name: 'Epic title' }).fill('Delivery');
  await page.getByRole('button', { name: 'Create Epic' }).click();
  await expect(page.getByRole('link', { name: 'Delivery' })).toBeVisible();

  await page.goto('/inbox');
  await page.getByRole('button', { name: 'Actions for Revisar flujo de planificación' }).click();
  await page.getByRole('menuitem', { name: 'Organize…' }).click();
  const organize = page.getByRole('dialog', { name: /Organize task/ });
  await organize.getByLabel('Project').selectOption({ label: 'Atlas' });
  await organize.getByLabel('Epic').selectOption({ label: 'Delivery' });
  await organize.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('link', { name: 'Revisar flujo de planificación' })).toHaveCount(0);

  await page.goto(overview);
  const epic = page.getByRole('link', { name: 'Delivery' });
  await expect(epic).toContainText('1 elementos · 0%');
  await epic.click();
  const board = new URL(page.url()).pathname;
  const move = page.getByRole('button', { name: 'Move Revisar flujo de planificación' });
  if (mobile) {
    const previous = page.getByRole('button', { name: 'Previous column' });
    await previous.click();
    await previous.click();
  }
  for (const status of ['Ready', 'In progress', 'Verify', 'Done']) {
    await move.focus();
    await move.press('Enter');
    await page.getByRole('menuitem', { name: status, exact: true }).click();
    if (mobile) await page.getByRole('button', { name: 'Next column' }).click();
    await expect(
      page.getByRole('region', { name: status, exact: true }).getByRole('link', {
        name: 'Revisar flujo de planificación',
      }),
    ).toBeVisible();
  }
  await page.getByRole('link', { name: 'Revisar flujo de planificación' }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Revisar flujo de planificación' })).toBeVisible();
  await page.goto(board);
  if (mobile) {
    const next = page.getByRole('button', { name: 'Next column' });
    await next.click();
    await next.click();
  }
  await expect(
    page.getByTestId('kanban-column-done').getByRole('link', {
      name: 'Revisar flujo de planificación',
    }),
  ).toBeVisible();
  await page.goto('/overview');
  await expect(
    page.getByRole('article', { name: 'Atlas' }).getByRole('progressbar'),
  ).toHaveAttribute('aria-valuenow', '100');
});
