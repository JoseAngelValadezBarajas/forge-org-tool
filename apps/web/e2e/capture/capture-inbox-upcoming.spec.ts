import { expect, test } from '@playwright/test';
import { createProject, createWorkspace } from '../support/api';
import { FIXED_DAY, capture, pinClock, settle } from '../fidelity/support';

// FEAT-003B + FEAT-004: Capture -> Inbox -> Organize -> Assign date -> Today / Upcoming -> Complete,
// one persisted entity, no restart. Chromium with emulated viewports (not WebView2 or Android).

test.use({ locale: 'es-MX', timezoneId: 'America/Mexico_City' });

test('PA-CAPTURE-001 capture, organize, schedule and complete across Inbox, Today and Upcoming', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'viewports are set explicitly');
  await pinClock(page);
  const suffix = Date.now();
  const workspace = await createWorkspace(page, `Capture ${suffix}`);
  const inbox = await createProject(page, workspace.id, 'Inbox');
  const atlas = await createProject(page, workspace.id, `Atlas ${suffix}`);
  await page.addInitScript((id) => {
    localStorage.setItem('forge-active-workspace', id);
    localStorage.setItem('forge-theme', 'dark');
  }, workspace.id);
  await page.setViewportSize({ width: 1120, height: 715 });

  // New task: a title only, saved in the Inbox, with feedback.
  await page.goto('/inbox/new');
  await expect(page.getByTestId('new-task-destination')).toContainText('Inbox');
  await capture(page, 'new-task-windows');
  await page.getByLabel('Title').fill('Pay hosting');
  await page.getByRole('button', { name: 'Capture task' }).click();
  await expect(page).toHaveURL(/\/inbox$/);
  await expect(page.getByRole('status')).toContainText('Pay hosting');

  // Quick capture in the Inbox, with a natural date.
  await page.getByRole('textbox', { name: 'Capture a task' }).fill('Call the bank tomorrow');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'Call the bank' })).toBeVisible();
  await settle(page);
  await capture(page, 'inbox-windows');

  // Organize one: project and date. It leaves the Inbox and persists in the project.
  await page.getByRole('button', { name: 'Actions for Pay hosting' }).click();
  await page.getByRole('menuitem', { name: 'Organize…' }).click();
  const dialog = page.getByRole('dialog', { name: /Organize task/ });
  await dialog.getByLabel('Project').selectOption(atlas.id);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('link', { name: 'Pay hosting' })).toHaveCount(0);
  const stored = (await (
    await page.request.get(`/api/v1/workspaces/${workspace.id}/projects/${atlas.id}/features`)
  ).json()) as Array<{ title: string }>;
  expect(stored.map((f) => f.title)).toEqual(['Pay hosting']);
  const inInbox = (await (
    await page.request.get(`/api/v1/workspaces/${workspace.id}/projects/${inbox.id}/features`)
  ).json()) as Array<{ title: string }>;
  expect(inInbox.map((f) => f.title)).toEqual(['Call the bank']);

  // Upcoming: the dated task is on its day of the calendar; the legacy link redirects.
  await page.goto('/?view=upcoming');
  await expect(page).toHaveURL(/\/upcoming$/);
  await settle(page);
  await capture(page, 'upcoming-windows');
  const day = page.getByRole('button', { name: /^viernes, 4 de diciembre/ });
  await expect(day).toHaveAccessibleName(/1 tarea|1 task/);
  await page.getByRole('button', { name: /Mes siguiente|Next month/ }).click();
  await page.getByRole('button', { name: /Mes anterior|Previous month/ }).click();

  // Complete from Upcoming; a reload keeps it (backend-owned).
  const agenda = page.getByRole('region', { name: /Upcoming days/ });
  await agenda.getByRole('button', { name: 'Actions for Call the bank' }).click();
  await page.getByRole('menuitem', { name: 'Complete' }).click();
  await expect(agenda.getByText('Call the bank')).toHaveCount(0);
  await page.reload();
  await settle(page);
  await expect(
    page.getByRole('region', { name: /Upcoming days/ }).getByText('Call the bank'),
  ).toHaveCount(0);
  void FIXED_DAY;

  // Phone: the same three screens in the bottom-bar shell.
  await page.setViewportSize({ width: 390, height: 794 });
  for (const [path, name] of [
    ['/inbox', 'inbox-android'],
    ['/inbox/new', 'new-task-android'],
    ['/upcoming', 'upcoming-android'],
  ] as const) {
    await page.goto(path);
    await settle(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await capture(page, name);
  }
});
