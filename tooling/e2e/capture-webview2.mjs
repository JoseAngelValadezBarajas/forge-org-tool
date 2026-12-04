/* global document, navigator, innerWidth */
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { allocatePort } from './e2e-environment.mjs';

const binary = fileURLToPath(
  new URL('../../apps/desktop/src-tauri/target/debug/forge-org-desktop.exe', import.meta.url),
);
const output = process.argv[2];
if (process.platform !== 'win32' || !output)
  throw new Error('Use Windows and supply an evidence directory.');
await mkdir(output, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'forge-capture-webview2-'));
const port = await allocatePort();
const host = spawn(binary, {
  windowsHide: true,
  env: {
    ...process.env,
    LOCALAPPDATA: join(profile, 'local'),
    WEBVIEW2_USER_DATA_FOLDER: join(profile, 'webview'),
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port} --remote-debugging-address=127.0.0.1`,
  },
  stdio: 'ignore',
});
await once(host, 'spawn');

const checks = [];
async function check(name, assertion) {
  try {
    await assertion();
    checks.push({ name, ok: true });
  } catch (error) {
    checks.push({ name, ok: false, error: error.message });
  }
}

let browser;
let userAgent;
try {
  const endpoint = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (host.exitCode !== null) throw new Error('Tauri exited before WebView2 was available.');
    if (
      await globalThis
        .fetch(`${endpoint}/json/version`)
        .then((res) => res.ok)
        .catch(() => false)
    )
      break;
    await delay(500);
  }
  browser = await chromium.connectOverCDP(endpoint, { timeout: 5000 });
  const context = browser.contexts()[0];
  const page = context.pages()[0] ?? (await context.waitForEvent('page'));
  page.setDefaultTimeout(5000);
  await page.waitForURL(/tauri\.localhost/);
  const origin = new URL(page.url()).origin;
  userAgent = await page.evaluate(() => navigator.userAgent);
  const sidebar = page.getByTestId('app-sidebar');
  const topbar = page.getByTestId('app-topbar');
  const primary = sidebar.getByRole('navigation', { name: 'Primary navigation' });
  const nav = (label) => primary.getByRole('link', { name: new RegExp(`^${label}(?:\\s|$)`) });
  const noOverflow = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  const screenshot = (name) =>
    page.screenshot({ path: join(output, `native-webview2-${name}.png`) });
  await check('WebView2 on tauri.localhost', () => {
    expect(userAgent).toMatch(/Edg\//);
    expect(origin).toMatch(/tauri\.localhost$/);
  });
  await check('Sidebar visible', () => expect(sidebar).toBeVisible());
  await check('Sidebar is 224 CSS px', async () =>
    expect((await sidebar.boundingBox()).width).toBe(224),
  );
  await check('Today active tint is copper', () =>
    expect(nav('Today')).toHaveCSS('background-color', 'rgb(48, 38, 30)'),
  );
  await check('Primary destinations visible', async () => {
    for (const name of ['Today', 'Inbox', 'Upcoming', 'Projects', 'Review'])
      await expect(nav(name)).toBeVisible();
    await expect(sidebar.getByText('Insights', { exact: true })).toBeVisible();
  });
  await check('Today is current', () =>
    expect(nav('Today')).toHaveAttribute('aria-current', 'page'),
  );
  await check('Insights is a destination', async () => {
    await expect(nav('Insights')).toHaveAttribute('href', '/insights');
  });
  await check('Local storage provider status bar', () =>
    expect(page.getByTestId('status-bar')).toContainText('Local'),
  );
  await check('No workspace chooser in sidebar', () =>
    expect(sidebar.getByRole('button', { name: /workspace/i })).toHaveCount(0),
  );
  await check('Workspace context in header', () =>
    expect(topbar.getByRole('button', { name: /workspace/i })).toBeVisible(),
  );
  await check('Appearance control absent from the header', () =>
    expect(topbar.getByRole('combobox')).toHaveCount(0),
  );
  await check('Today has real capture', () =>
    expect(page.getByRole('textbox', { name: 'Capture a task' })).toBeVisible(),
  );
  await check('Upcoming navigation', async () => {
    await nav('Upcoming').click();
    await expect(page).toHaveURL(/\/upcoming$/);
  });
  await check('Ctrl+K opens search', async () => {
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
  });
  await check('Sidebar collapses', async () => {
    await sidebar.getByRole('button', { name: /collapse/i }).click();
    expect((await sidebar.boundingBox()).width).toBe(72);
  });
  await check('Collapsed Inbox has an accessible name', () => expect(nav('Inbox')).toBeVisible());
  await check('Tab from Today focuses Inbox', async () => {
    await nav('Today').focus();
    await page.keyboard.press('Tab');
    await expect(nav('Inbox')).toBeFocused();
  });
  await check('More deep link loads inside Tauri', async () => {
    await page.goto(`${origin}/more`);
    await expect(page.getByTestId('more-view')).toBeVisible();
  });
  await check('No horizontal document overflow', noOverflow);

  await check('New task via Inbox and notes captured through the native transport', async () => {
    await nav('Inbox').click();
    await page.getByRole('textbox', { name: 'Capture a task' }).fill('Check native persistence');
    await page.getByRole('button', { name: 'New task' }).click();
    await expect(page.getByLabel('Title')).toHaveValue('Check native persistence');
    await page.getByLabel('Notes (optional)').fill('Synthetic WebView2 fixture.');
    await page.getByLabel('Date', { exact: true }).selectOption('tomorrow');
    await screenshot('new-task');
    await page.getByRole('button', { name: 'Capture task' }).click();
    await expect(page.getByRole('link', { name: 'Check native persistence' })).toBeVisible();
    await screenshot('inbox');
    await noOverflow();
  });
  await check('Organize from Inbox, then complete in Upcoming and reload', async () => {
    await page.getByRole('button', { name: 'Actions for Check native persistence' }).click();
    await page.getByRole('menuitem', { name: 'Organize…' }).click();
    const dialog = page.getByRole('dialog', { name: /Organize task/ });
    await dialog.getByLabel('Priority').selectOption('high');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toHaveCount(0);
    await nav('Upcoming').click();
    const agenda = page.getByRole('region', { name: 'Upcoming days' });
    await expect(agenda.getByRole('link', { name: 'Check native persistence' })).toBeVisible();
    await screenshot('upcoming');
    const actions = agenda.getByRole('button', { name: 'Actions for Check native persistence' });
    await actions.focus();
    await actions.press('Enter');
    await page.getByRole('menuitem', { name: 'Complete', exact: true }).click();
    await expect(agenda.getByText('Check native persistence')).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('upcoming-page')).toBeVisible();
    await expect(agenda.getByText('Check native persistence')).toHaveCount(0);
    await noOverflow();
  });
  if (process.argv.includes('--planning')) {
    await check('Projects, Epic and Work Item persist through native transport', async () => {
      await nav('Projects').click();
      const main = page.getByRole('main');
      await main.getByRole('button', { name: 'New project' }).click();
      await page.getByRole('textbox', { name: 'Project name' }).fill('WebView2 Planning');
      await page.getByRole('button', { name: 'Create project' }).click();
      const card = main.getByRole('article', { name: 'WebView2 Planning' });
      await expect(card.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
      await screenshot('projects');
      await card.getByRole('link').click();
      await main.getByRole('button', { name: 'New Epic' }).click();
      await page.getByRole('textbox', { name: 'Epic title' }).fill('Delivery');
      await page.getByRole('button', { name: 'Create Epic' }).click();
      const epic = main.getByRole('link', { name: 'Delivery' });
      await expect(epic).toBeVisible();
      await screenshot('project-overview');
      await epic.click();
      await main.getByRole('button', { name: 'Add work item to Ready' }).click();
      await page.getByRole('textbox', { name: 'Work Item title' }).fill('Verify planning host');
      await page.getByRole('button', { name: 'Create Work Item' }).click();
      await expect(
        page.getByTestId('kanban-column-ready').getByRole('link', {
          name: 'Verify planning host',
        }),
      ).toBeVisible();
      await page.reload();
      await expect(
        page.getByTestId('kanban-column-ready').getByRole('link', {
          name: 'Verify planning host',
        }),
      ).toBeVisible();
      await noOverflow();
      await screenshot('board');
    });
    await check('Work Item, Review, Insights and Settings read the same native state', async () => {
      await page
        .getByTestId('kanban-column-ready')
        .getByRole('link', { name: 'Verify planning host' })
        .click();
      await expect(page.getByRole('heading', { name: 'Work item', level: 1 })).toBeVisible();
      await screenshot('work-item');
      await page.getByRole('button', { name: 'Iniciar trabajo' }).click();
      await page.getByRole('button', { name: 'Enviar a Verify' }).click();
      await expect(page.getByRole('combobox', { name: 'Work item status' })).toHaveValue('verify');
      await nav('Review').click();
      await expect(page).toHaveURL(/\/review$/);
      await expect(page.getByRole('article', { name: 'Verify planning host' })).toBeVisible();
      await screenshot('review');
      await nav('Insights').click();
      await expect(page.getByTestId('insights-verify')).toContainText('1');
      await screenshot('insights');
      await page.getByTestId('app-sidebar').getByRole('link', { name: 'Settings' }).click();
      await page.getByText('Acerca de Forge', { exact: true }).first().click();
      await expect(page.getByTestId('about-version')).toHaveText(/\d+\.\d+\.\d+/);
      await screenshot('settings');
      await noOverflow();
    });
  }
} catch (error) {
  checks.push({ name: 'Launch and connect to rebuilt Tauri', ok: false, error: error.message });
} finally {
  if (host.exitCode === null) {
    spawnSync('taskkill.exe', ['/PID', String(host.pid), '/T', '/F'], { windowsHide: true });
    host.kill();
  }
  await browser?.close();
}

await writeFile(
  join(output, 'native-webview2-report.json'),
  JSON.stringify({ userAgent, checks }, null, 2),
);
for (const result of checks) console.log(`${result.ok ? 'PASS' : 'FAIL'} ${result.name}`);
if (checks.some((result) => !result.ok)) process.exitCode = 1;
