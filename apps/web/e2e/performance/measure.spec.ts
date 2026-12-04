import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { createFeature, createProject, createWorkspace } from '../support/api';

// Measurement, not a budget: it records how long real navigations take against a populated
// workspace in Chromium (dev-style local server, headless, one machine). It asserts only that the
// pages render. Set FORGE_EVIDENCE_DIR to write the numbers; no thresholds are enforced because the
// product has no agreed budgets yet.
const EVIDENCE_DIR = process.env.FORGE_EVIDENCE_DIR;
const PROJECTS = 5;
const ITEMS_PER_PROJECT = 40;

async function timed(page: Page, path: string, ready: () => Promise<unknown>) {
  const start = Date.now();
  await page.goto(path);
  await ready();
  return Date.now() - start;
}

test('PERF-001 measures page loads with a populated workspace', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'one reference viewport');
  test.setTimeout(240_000);
  const suffix = Date.now();
  const workspace = await createWorkspace(page, `Perf ${suffix}`);
  const statuses = ['backlog', 'in_progress', 'verify', 'done'];
  let firstProject = '';
  for (let p = 0; p < PROJECTS; p += 1) {
    const project = await createProject(page, workspace.id, `Perf project ${p} ${suffix}`);
    firstProject ||= project.id;
    for (let i = 0; i < ITEMS_PER_PROJECT; i += 1) {
      await createFeature(page, workspace.id, project.id, {
        title: `Item ${p}-${i}`,
        kind: i % 5 === 0 ? 'bug' : 'story',
        status: statuses[i % statuses.length],
      });
    }
  }
  await page.addInitScript(
    (id) => localStorage.setItem('forge-active-workspace', id),
    workspace.id,
  );
  await page.setViewportSize({ width: 1120, height: 760 });

  const results: Record<string, number> = {};
  results['Today'] = await timed(page, '/', () =>
    expect(page.getByRole('heading', { name: 'Today' })).toBeVisible(),
  );
  results['Projects'] = await timed(page, '/overview', () =>
    expect(page.getByText(`Perf project 0 ${suffix}`).first()).toBeVisible(),
  );
  results['Board'] = await timed(page, `/planning/${workspace.id}/${firstProject}`, () =>
    expect(page.getByRole('heading', { name: /· Epics/ })).toBeVisible(),
  );
  results['Review'] = await timed(page, '/review', () =>
    expect(page.getByRole('heading', { name: 'Review' }).first()).toBeVisible(),
  );
  results['Insights'] = await timed(page, '/insights', () =>
    expect(page.getByRole('group', { name: 'Summary' })).toBeVisible(),
  );
  results['Settings'] = await timed(page, '/settings', () =>
    expect(page.getByRole('button', { name: /Appearance/ })).toBeVisible(),
  );

  // In-app navigation (no document load): click through the sidebar.
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  const clicked: Record<string, number> = {};
  for (const name of ['Review', 'Insights', 'Today']) {
    const start = Date.now();
    await nav.getByRole('link', { name: new RegExp(`^${name}`) }).click();
    await expect(page.getByRole('heading', { name }).first()).toBeVisible();
    clicked[name] = Date.now() - start;
  }

  const memory = await page.evaluate(() => {
    const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return m ? Math.round(m.usedJSHeapSize / 1024 / 1024) : null;
  });
  const summary = {
    method:
      'Playwright, headless Chromium, 1120x760, local web server + SQLite API, wall clock from goto to the first expected element; one run each',
    data: { projects: PROJECTS, workItems: PROJECTS * ITEMS_PER_PROJECT },
    pageLoadMs: results,
    navigationClickMs: clicked,
    usedJsHeapMb: memory,
  };
  info.annotations.push({ type: 'performance', description: JSON.stringify(summary) });
  if (EVIDENCE_DIR) {
    mkdirSync(EVIDENCE_DIR, { recursive: true });
    writeFileSync(join(EVIDENCE_DIR, 'performance.json'), JSON.stringify(summary, null, 2));
  }
});
