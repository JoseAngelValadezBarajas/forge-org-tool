import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { createFeature, createProject, createWorkspace } from '../support/api';
import {
  capture,
  compareFrame,
  contrastAudit,
  EVIDENCE_DIR,
  loadedFonts,
  measure,
  pinClock,
  settle,
  typography,
  VIEWPORTS,
  writeReport,
  type Row,
  type TypeRow,
} from './support';

const frameIds = {
  windows: { projects: '394:1083', overview: '394:1459', board: '394:1711' },
  android: { projects: '394:1335', overview: '394:1608', board: '394:1892' },
};
const columns = ['backlog', 'ready', 'in_progress', 'verify', 'done'] as const;

async function createEpic(page: Page, workspace: string, project: string, title: string) {
  const response = await page.request.post(
    `/api/v1/workspaces/${workspace}/projects/${project}/epics`,
    { data: { title } },
  );
  expect(response.status(), await response.text()).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

async function seed(page: Page) {
  await pinClock(page);
  const { id: workspace } = await createWorkspace(page, 'Workspace FEAT-005');
  const core = { project: '', epic: '' };
  await createProject(page, workspace, 'Inbox');
  for (const [name, titles, count, done] of [
    ['FormiAI', ['Detection', 'Media', 'Delivery'], 18, 13],
    ['AutoFund', ['Intake', 'Candidates'], 12, 5],
    ['CoreFoundry', ['Theme Engine V2', 'Component Library V2', 'Developer Experience'], 26, 17],
    ['Forge', ['Projects', 'Planning', 'Delivery'], 14, 11],
  ] as const) {
    const { id: project } = await createProject(page, workspace, name);
    const epics = [];
    for (const title of titles) epics.push(await createEpic(page, workspace, project, title));
    if (name === 'CoreFoundry') {
      core.project = project;
      core.epic = epics[1];
      const board = [
        ['Documentar API', 'story', 'low', 'backlog'],
        ['Ajustar tokens', 'story', 'medium', 'ready'],
        ['Integrar paquetes', 'story', 'high', 'in_progress'],
        ['Corregir estados', 'bug', 'medium', 'in_progress'],
        ['Probar Android', 'story', 'high', 'verify'],
        ['Actualizar iconos', 'story', 'low', 'done'],
      ];
      for (const [title, kind, priority, status] of board) {
        await createFeature(page, workspace, project, {
          epic_id: core.epic,
          title,
          kind,
          priority,
          status,
        });
      }
      for (let index = 0; index < count - board.length; index++) {
        await createFeature(page, workspace, project, {
          epic_id: index < 8 ? epics[0] : index < 14 ? epics[2] : null,
          title: `Trabajo de CoreFoundry ${index + 1}`,
          kind: 'story',
          status: index < done - 1 ? 'done' : 'ready',
        });
      }
    } else {
      for (let index = 0; index < count; index++) {
        await createFeature(page, workspace, project, {
          epic_id: epics[index % epics.length],
          title: `Trabajo de ${name} ${index + 1}`,
          kind: 'story',
          status: index < done ? 'done' : 'ready',
        });
      }
    }
  }
  await createFeature(page, workspace, core.project, {
    title: 'Revisar integración de paquetes',
    kind: 'story',
    status: 'in_progress',
  });
  await page.addInitScript((id) => {
    localStorage.setItem('forge-active-workspace', id);
    if (!localStorage.getItem('forge-theme')) localStorage.setItem('forge-theme', 'dark');
  }, workspace);
  return { workspace, ...core };
}

test.use({ locale: 'es-MX', launchOptions: { args: ['--disable-lcd-text'] } });

test('FEAT-005 measures the six planning references with persisted data', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'both viewport sizes are set explicitly');
  test.setTimeout(60_000);
  const data = await seed(page);
  const screens = {
    projects: '/overview',
    overview: `/projects/${data.workspace}/${data.project}`,
    board: `/planning/${data.workspace}/${data.project}/epics/${data.epic}`,
  };
  const all: Row[] = [];
  for (const platform of ['windows', 'android'] as const) {
    const mobile = platform === 'android';
    await page.setViewportSize(VIEWPORTS[platform]);
    for (const screen of ['projects', 'overview', 'board'] as const) {
      await page.goto(screens[screen]);
      await settle(page);
      await expect(page.getByTestId('application-shell')).toHaveAttribute('data-theme', 'dark');
      const heading = page.getByRole('heading', { level: 1 });
      const x = mobile ? 24 : screen === 'board' ? 249 : 273;
      const y = mobile ? 79 : 68;
      const rows: Row[] = [];
      const types: TypeRow[] = [];
      await measure(rows, 'Heading', heading, { x, y, h: mobile ? 34 : 36 });
      await typography(types, 'Heading', heading, mobile ? 28 : 30, 600);
      if (screen === 'projects') {
        await expect(page.locator('main article')).toHaveCount(4);
        await expect(page.getByRole('progressbar')).toHaveCount(4);
        await measure(
          rows,
          'Project controls',
          page.getByRole('group', { name: 'Project list controls' }),
          {
            x,
            y: mobile ? 146 : 142,
            w: mobile ? 342 : 799,
            h: mobile ? 36 : 38,
          },
        );
        await measure(rows, 'Projects lead card', page.getByRole('article', { name: 'FormiAI' }), {
          x,
          y: mobile ? 194 : 196,
          w: mobile ? 342 : 392,
          h: 100,
        });
        await measure(rows, 'Project progress track', page.getByRole('progressbar'), {
          x: mobile ? 37 : 286,
          y: mobile ? 270.5 : 272.5,
          w: mobile ? 270 : 320,
          h: 5,
        });
        if (!mobile)
          await measure(rows, 'Recent heading', page.getByRole('heading', { name: 'Reciente' }), {
            x,
            y: 445,
            h: 25,
          });
      } else if (screen === 'overview') {
        const row = page.getByRole('link', { name: 'Theme Engine V2', exact: true });
        await expect(row).toBeVisible();
        await measure(
          rows,
          'Active Epic list heading',
          page.getByRole('heading', { name: /Epics activos/ }),
          {
            x,
            y: mobile ? 192 : 194,
            h: 25,
          },
        );
        await measure(rows, 'First Epic row', row.locator('..'), {
          x,
          y: mobile ? 229 : 235,
          h: mobile ? 62 : 60,
        });
        await measure(
          rows,
          'Milestone heading',
          page.getByRole('heading', { name: 'Próximo hito' }),
          { x, y: mobile ? 464 : 480, h: 25 },
        );
      } else {
        const board = page.getByTestId('epic-work-item-board');
        await expect(board.locator('[data-kanban-status]')).toHaveCount(mobile ? 1 : 5);
        const item = page.getByRole('article', { name: 'Integrar paquetes', exact: true });
        await measure(rows, 'Board', board, { x, y: 194, w: mobile ? 342 : 847, h: 262 });
        await measure(rows, 'First In Progress card', item, {
          x: mobile ? 24 : 591,
          y: 228,
          w: mobile ? 342 : 163,
          h: 88,
        });
        await measure(
          rows,
          'Work item action',
          page.getByRole('button', { name: 'New Work Item' }),
          { y: mobile ? 525 : 142, h: 36 },
        );
        if (mobile)
          await measure(
            rows,
            'Column selector',
            page.getByRole('group', { name: 'Board columns' }),
            { x, y: 146, w: 342, h: 36 },
          );
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        VIEWPORTS[platform].width,
      );
      const label = `${screen}-${platform}`;
      const name = `chromium-${label}-dark`;
      await capture(page, name);
      await compareFrame(
        page,
        fileURLToPath(
          new URL(
            `../../../../docs/evidence/feat-005-projects-planning/reference/${label}.png`,
            import.meta.url,
          ),
        ),
        frameIds[platform][screen],
        mobile ? 32 : 45,
        VIEWPORTS[platform],
        name,
      );
      writeReport(
        `measurements-${label}`,
        `FEAT-005 ${label}`,
        rows,
        types,
        `Loaded fonts: ${(await loadedFonts(page)).faces.join(', ')}.`,
      );
      all.push(...rows.map((row) => ({ ...row, element: `${label}: ${row.element}` })));
    }
  }
  expect(all.filter(({ ok }) => !ok)).toEqual([]);
});

test('FEAT-005 Board keeps all five states reachable on a narrow viewport', async ({
  page,
}, info) => {
  const { id: workspace } = await createWorkspace(page, `Column navigation ${info.project.name}`);
  const { id: project } = await createProject(page, workspace, 'Planning');
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(`/planning/${workspace}/${project}/board`);
  const selector = page.getByRole('group', { name: 'Board columns' });
  const previous = selector.getByRole('button', { name: 'Previous column' });
  await previous.focus();
  await previous.press('ArrowLeft');
  await previous.press('ArrowLeft');
  for (const [index, status] of columns.entries()) {
    await expect(page.getByTestId(`kanban-column-${status}`)).toBeVisible();
    await expect(selector).toContainText(`${index + 1}/5`);
    if (index < 4) await selector.getByRole('button', { name: 'Next column' }).click();
  }
});

test('FEAT-005 resolves every theme before taking planning screenshots', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'both viewport sizes are set explicitly');
  test.setTimeout(120_000);
  const { id: workspace } = await createWorkspace(page, 'Planning themes');
  const { id: project } = await createProject(page, workspace, 'Atlas');
  const epic = await createEpic(page, workspace, project, 'Delivery');
  await createFeature(page, workspace, project, {
    title: 'Verificar contraste',
    kind: 'story',
    epic_id: epic,
    status: 'in_progress',
  });
  await page.addInitScript((id) => localStorage.setItem('forge-active-workspace', id), workspace);
  const report = [];
  for (const [preference, scheme] of [
    ['dark', 'dark'],
    ['light', 'light'],
    ['high-contrast', 'dark'],
    ['system', 'light'],
    ['system', 'dark'],
  ] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.setViewportSize(VIEWPORTS.windows);
    await page.goto('/settings');
    await page.getByRole('button', { name: /Apariencia/ }).click();
    await page.getByRole('combobox', { name: 'Theme' }).selectOption(preference);
    await page.keyboard.press('Escape');
    const effective = preference === 'system' ? scheme : preference;
    await expect(page.locator('html')).toHaveAttribute('data-cf-theme-mode', effective);
    for (const platform of ['windows', 'android'] as const) {
      await page.setViewportSize(VIEWPORTS[platform]);
      for (const [screen, path] of [
        ['projects', '/overview'],
        ['overview', `/projects/${workspace}/${project}`],
        ['board', `/planning/${workspace}/${project}/epics/${epic}`],
      ] as const) {
        await page.goto(path);
        await settle(page);
        await expect(page.locator('html')).toHaveAttribute('data-cf-theme-mode', effective);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const contrast = await contrastAudit(page, '#main');
        report.push({ screen, platform, preference, effective, contrast });
        if (preference !== 'dark') {
          const mode = preference === 'system' ? `system-${scheme}` : preference;
          await capture(page, `chromium-${screen}-${platform}-${mode}`);
        }
      }
    }
  }
  if (EVIDENCE_DIR)
    writeFileSync(join(EVIDENCE_DIR, 'themes.json'), JSON.stringify(report, null, 2));
});

test('FEAT-005 contains boards and long names under responsive text scaling', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'tests the width matrix explicitly');
  test.setTimeout(120_000);
  const { id: workspace } = await createWorkspace(page, 'Planning text stress');
  const { id: project } = await createProject(
    page,
    workspace,
    'A workspace project with a very long name',
  );
  await createProject(page, workspace, 'Empty project');
  const titles = Array.from(
    { length: 12 },
    (_, index) => `Planning deliverable with a long title ${index + 1}`,
  );
  for (const title of titles) await createEpic(page, workspace, project, title);
  await createFeature(page, workspace, project, {
    title: 'A work item with a long unbroken identifier abcdefghijklmnopqrstuvwxyz0123456789',
    kind: 'bug',
    status: 'in_progress',
  });
  await page.addInitScript((id) => localStorage.setItem('forge-active-workspace', id), workspace);
  for (const width of [320, 360, 375, 390, 1120]) {
    await page.setViewportSize({ width, height: width < 720 ? 794 : 715 });
    for (const scale of [1, 1.5, 2]) {
      for (const [screen, path] of [
        ['projects', '/overview'],
        ['overview', `/projects/${workspace}/${project}`],
        ['board', `/planning/${workspace}/${project}/board`],
      ] as const) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        if (screen === 'projects') await expect(page.getByRole('progressbar')).toHaveCount(2);
        if (screen === 'overview')
          await expect(
            page.getByRole('region', { name: /Epics activos/ }).getByRole('link'),
          ).toHaveCount(12);
        if (screen === 'board') await expect(page.getByTestId('board-work-item')).toBeVisible();
        await page.evaluate((multiplier) => {
          const elements = Array.from(document.querySelectorAll<HTMLElement>('body *'));
          const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
          elements.forEach((element, index) =>
            element.style.setProperty('font-size', `${sizes[index] * multiplier}px`, 'important'),
          );
          window.dispatchEvent(new Event('resize'));
        }, scale);
        expect
          .soft(
            await page.evaluate(() => document.documentElement.scrollWidth),
            `${screen}, ${width}px, ${scale}×`,
          )
          .toBeLessThanOrEqual(width);
        if (scale === 2 && [320, 1120].includes(width))
          await capture(page, `stress-chromium-${screen}-${width}-text-2x`);
      }
    }
  }
});
