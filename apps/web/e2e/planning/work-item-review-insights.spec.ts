import { expect, test, type Page } from '@playwright/test';
import { createFeature, createProject, createWorkspace } from '../support/api';

async function open(page: Page, workspace: string) {
  await page.addInitScript((id) => localStorage.setItem('forge-active-workspace', id), workspace);
}

test('a work item travels from In Progress through Review to Done and the counters follow', async ({
  page,
}, info) => {
  const { id: workspace } = await createWorkspace(page, `Flow ${info.project.name}`);
  const { id: project } = await createProject(page, workspace, 'Atlas');
  const story = await createFeature(page, workspace, project, {
    title: 'Pantalla de resumen',
    kind: 'story',
    status: 'in_progress',
  });
  await createFeature(page, workspace, project, {
    title: 'Otro trabajo',
    kind: 'story',
    status: 'ready',
  });
  await open(page, workspace);

  await page.goto(`/planning/${workspace}/${project}/features/${story.id}`);
  await expect(page.getByRole('heading', { name: 'Pantalla de resumen', level: 2 })).toBeVisible();
  await page.getByText('+ Añadir criterio').click();
  await page.getByRole('textbox', { name: 'Acceptance criterion' }).fill('Muestra datos reales');
  await page.getByRole('button', { name: 'Add criterion' }).click();
  await expect(page.getByTestId('criteria-count')).toHaveText('0/1');

  await page.getByRole('button', { name: 'Enviar a Verify' }).click();
  await expect(page.getByRole('combobox', { name: 'Work item status' })).toHaveValue('verify');

  await page.goto('/review');
  await expect(page.getByRole('button', { name: /Pendientes · 1/ })).toBeVisible();
  const card = page.getByRole('article', { name: 'Pantalla de resumen' });
  await expect(card).toContainText('0 de 1 criterios marcados');
  await page.goto('/insights');
  await expect(page.getByTestId('insights-verify')).toContainText('1');
  await expect(page.getByTestId('insights-verify-signal')).toContainText('1 elemento en Verify');

  await page.goto('/review');
  await page.getByRole('article', { name: 'Pantalla de resumen' }).getByRole('link').click();
  await page.getByRole('button', { name: 'Marcar como Done' }).click();
  await expect(page.getByRole('combobox', { name: 'Work item status' })).toHaveValue('done');

  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Work item status' })).toHaveValue('done');
  await page.goto('/review');
  await expect(page.getByText('Nada espera verificación')).toBeVisible();
  await page.goto('/insights');
  await expect(page.getByTestId('insights-verify')).toContainText('0');
  await expect(page.getByTestId('insights-verify-signal')).toHaveText('Nada en Verify');
  await expect(page.getByTestId('insights-completed')).toContainText('1');
});

test('legacy verify links land on Review', async ({ page }) => {
  await page.goto('/?view=verify');
  await expect(page).toHaveURL(/\/review$/);
});

test('a Bug keeps its reproduction and an empty workspace shows honest empty states', async ({
  page,
}, info) => {
  const { id: workspace } = await createWorkspace(page, `Empty ${info.project.name}`);
  await open(page, workspace);
  await page.goto('/review');
  await expect(page.getByText('Nada espera verificación')).toBeVisible();
  await page.goto('/insights');
  await expect(page.getByTestId('insights-completed')).toContainText('0');
  await expect(page.getByText('Ningún elemento bloqueado')).toBeVisible();

  const { id: project } = await createProject(page, workspace, 'Atlas');
  const bug = await createFeature(page, workspace, project, {
    title: 'Se cierra al abrir',
    kind: 'bug',
    bug_severity: 'high',
    steps_to_reproduce: 'Abrir ajustes',
    expected_result: 'Se abre el panel',
    actual_result: 'La app se cierra',
    status: 'backlog',
  });
  await page.goto(`/planning/${workspace}/${project}/features/${bug.id}`);
  await expect(page.getByText('Abrir ajustes')).toBeVisible();
  await expect(page.getByText('La app se cierra')).toBeVisible();
  await expect(page.getByRole('button', { name: '+ Añadir' })).toBeVisible();
});

test('work of another workspace never appears in Review or Insights', async ({ page }, info) => {
  const { id: a } = await createWorkspace(page, `Iso A ${info.project.name}`);
  const { id: b } = await createWorkspace(page, `Iso B ${info.project.name}`);
  const { id: pa } = await createProject(page, a, 'A');
  await createFeature(page, a, pa, { title: 'Solo en A', kind: 'story', status: 'verify' });
  await open(page, b);
  await page.goto('/review');
  await expect(page.getByText('Solo en A')).toHaveCount(0);
  await page.goto('/insights');
  await expect(page.getByTestId('insights-verify')).toContainText('0');
});

test('Settings rows open their sections and the theme choice persists', async ({ page }) => {
  await page.goto('/settings');
  for (const row of [
    'Apariencia',
    'Densidad',
    'Recordatorios',
    'Almacenamiento',
    'Importar y exportar',
    'Acerca de Forge',
  ])
    await expect(page.getByText(row, { exact: true }).first()).toBeVisible();
  await page.getByText('Apariencia', { exact: true }).first().click();
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-cf-theme-mode', 'light');
  await page.getByText('Acerca de Forge', { exact: true }).first().click();
  await expect(page.getByText(/\d+\.\d+\.\d+/).first()).toBeVisible();
});

test('criteria marks toggle by pointer and keyboard, persist and update the counter', async ({
  page,
}, info) => {
  const { id: workspace } = await createWorkspace(page, `Marks ${info.project.name}`);
  const { id: project } = await createProject(page, workspace, 'Atlas');
  const story = await createFeature(page, workspace, project, {
    title: 'Con criterios',
    kind: 'story',
    status: 'in_progress',
  });
  const base = `/api/v1/workspaces/${workspace}/projects/${project}/features/${story.id}`;
  for (const description of ['Primero', 'Segundo'])
    await page.request.post(`${base}/acceptance-criteria`, { data: { description } });
  await open(page, workspace);
  await page.goto(`/planning/${workspace}/${project}/features/${story.id}`);
  const first = page.getByRole('checkbox', { name: 'Satisfy Primero' });
  const second = page.getByRole('checkbox', { name: 'Satisfy Segundo' });
  await expect(page.getByTestId('criteria-count')).toHaveText('0/2');

  await first.click();
  await expect(first).toBeChecked();
  await expect(page.getByTestId('criteria-count')).toHaveText('1/2');
  await second.focus();
  await expect(second).toBeFocused();
  await page.keyboard.press('Space');
  await expect(second).toBeChecked();
  await expect(page.getByTestId('criteria-count')).toHaveText('2/2');
  await first.click();
  await expect(page.getByTestId('criteria-count')).toHaveText('1/2');

  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Satisfy Primero' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Satisfy Segundo' })).toBeChecked();
  await expect(page.getByTestId('criteria-count')).toHaveText('1/2');

  // The mark and the text never overlap, and the touch target is at least 44 px.
  const target = await page.getByRole('checkbox', { name: 'Satisfy Primero' }).boundingBox();
  expect(target!.width).toBeGreaterThanOrEqual(44);
  expect(target!.height).toBeGreaterThanOrEqual(44);
  const mark = await page.locator('li[data-state] svg').first().boundingBox();
  const text = await page.getByText('Primero', { exact: true }).boundingBox();
  expect(mark!.x + mark!.width).toBeLessThanOrEqual(text!.x);
});
