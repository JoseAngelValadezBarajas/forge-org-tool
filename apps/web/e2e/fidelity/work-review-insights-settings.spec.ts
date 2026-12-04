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
  settle,
  typography,
  VIEWPORTS,
  writeReport,
  type Row,
  type TypeRow,
} from './support';

const frames = {
  'work-item': { windows: '395:916', android: '395:1096', dir: 'feat-006-work-items-review' },
  review: { windows: '395:1234', android: '395:1379', dir: 'feat-006-work-items-review' },
  insights: { windows: '395:1469', android: '395:1649', dir: 'feat-007-insights-settings' },
  settings: { windows: '395:1775', android: '395:1938', dir: 'feat-007-insights-settings' },
} as const;
type Screen = keyof typeof frames;

async function post(page: Page, path: string, data: unknown) {
  const response = await page.request.post(path, { data });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()) as { id: string };
}

/** Deterministic fixture created through the real API: the data of the eight frames. */
async function seed(page: Page) {
  const { id: workspace } = await createWorkspace(
    page,
    `W${Math.random().toString(36).slice(2, 5)}`,
  );
  await createProject(page, workspace, 'Inbox');
  const base = `/api/v1/workspaces/${workspace}`;
  const forge = await createProject(page, workspace, 'Forge');
  const core = await createProject(page, workspace, 'CoreFoundry');
  const epic = await post(page, `${base}/projects/${core.id}/epics`, {
    title: 'Component Library V2',
  });
  const criteria = async (project: string, feature: string, texts: string[], marked: number) => {
    for (const [index, description] of texts.entries()) {
      const criterion = await post(
        page,
        `${base}/projects/${project}/features/${feature}/acceptance-criteria`,
        { description },
      );
      if (index < marked)
        await page.request.patch(
          `${base}/projects/${project}/features/${feature}/acceptance-criteria/${criterion.id}`,
          { data: { satisfied: true } },
        );
    }
  };
  const item = await createFeature(page, workspace, core.id, {
    epic_id: epic.id,
    title: 'Revisar integración de paquetes',
    description: 'Actualizar el consumidor y verificar el Theme Engine V2.',
    kind: 'story',
    priority: 'high',
    status: 'in_progress',
  });
  await criteria(
    core.id,
    item.id,
    ['Instalar paquetes publicados', 'Validar roles semánticos', 'Ejecutar pruebas de integración'],
    2,
  );
  const theme = await createFeature(page, workspace, core.id, {
    title: 'Integración de Theme Engine',
    kind: 'story',
    status: 'verify',
  });
  await criteria(core.id, theme.id, ['Tokens', 'Roles', 'Pruebas'], 2);
  const android = await createFeature(page, workspace, forge.id, {
    title: 'Probar Android',
    kind: 'story',
    status: 'verify',
  });
  await criteria(forge.id, android.id, ['Instala', 'Abre', 'Navega', 'Cierra'], 3);
  for (let index = 0; index < 24; index++)
    await createFeature(page, workspace, forge.id, {
      title: `Trabajo terminado ${index + 1}`,
      kind: 'story',
      status: 'done',
    });
  for (let index = 0; index < 3; index++) {
    const blocker = await createFeature(page, workspace, forge.id, {
      title: `Bloqueante ${index + 1}`,
      kind: 'story',
      status: 'in_progress',
    });
    const blocked = await createFeature(page, workspace, forge.id, {
      title: `Bloqueada ${index + 1}`,
      kind: 'story',
      status: 'ready',
    });
    await post(page, `${base}/projects/${forge.id}/dependencies`, {
      blocking_feature_id: blocker.id,
      blocked_feature_id: blocked.id,
    });
  }
  for (let index = 0; index < 3; index++)
    await createFeature(page, workspace, forge.id, {
      title: `En curso ${index + 1}`,
      kind: 'story',
      status: 'in_progress',
    });
  await page.addInitScript((id) => {
    localStorage.setItem('forge-active-workspace', id);
    if (!localStorage.getItem('forge-theme')) localStorage.setItem('forge-theme', 'dark');
  }, workspace);
  return { workspace, project: core.id, item: item.id };
}

test.use({ locale: 'es-MX', launchOptions: { args: ['--disable-lcd-text'] } });

test('FEAT-006/007 measures the eight references with persisted data', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'both viewport sizes are set explicitly');
  test.setTimeout(120_000);
  const data = await seed(page);
  const paths: Record<Screen, string> = {
    'work-item': `/planning/${data.workspace}/${data.project}/features/${data.item}`,
    review: '/review',
    insights: '/insights',
    settings: '/settings',
  };
  const all: Row[] = [];
  for (const platform of ['windows', 'android'] as const) {
    const mobile = platform === 'android';
    await page.setViewportSize(VIEWPORTS[platform]);
    for (const screen of Object.keys(frames) as Screen[]) {
      await page.goto(paths[screen]);
      await settle(page);
      await expect(page.getByTestId('application-shell')).toHaveAttribute('data-theme', 'dark');
      const x = mobile ? 24 : 273;
      const w = mobile ? 342 : 799;
      const rows: Row[] = [];
      const types: TypeRow[] = [];
      const heading = page.getByRole('heading', { level: 1 });
      await measure(rows, 'Heading', heading, { x, y: mobile ? 79 : 68, h: mobile ? 34 : 36 });
      await typography(types, 'Heading', heading, mobile ? 28 : 30, 600);
      if (screen === 'work-item') {
        const status = page.getByRole('combobox', { name: 'Work item status' });
        await measure(rows, 'Status select', status, {
          x,
          y: mobile ? undefined : 275,
          w: mobile ? 166 : 190,
          h: 36,
        });
        // Figma 395:913: the label starts 28 px after the row (18 px mark, 10 px gap).
        await measure(rows, 'Criterion label', page.getByText('Instalar paquetes publicados'), {
          x: x + 28,
          h: 16,
        });
        await typography(
          types,
          'Criterion label',
          page.getByText('Instalar paquetes publicados'),
          13,
          400,
        );
        await measure(
          rows,
          'Criterion mark target',
          page.getByRole('checkbox', { name: 'Satisfy Instalar paquetes publicados' }),
          { w: 44, h: 44 },
        );
        await measure(
          rows,
          'Primary action',
          page.getByRole('button', { name: 'Enviar a Verify' }),
          {
            x,
            y: mobile ? undefined : 595,
            w,
            h: mobile ? 44 : 36,
          },
        );
        await expect(page.getByTestId('criteria-count')).toHaveText('2/3');
      } else if (screen === 'review') {
        await expect(page.getByRole('article')).toHaveCount(2);
        const card = page.getByRole('article', { name: 'Probar Android' });
        await measure(rows, 'First card', card, { x, y: mobile ? undefined : 230, w, h: 126 });
        await measure(
          rows,
          'Second card',
          page.getByRole('article', { name: 'Integración de Theme Engine' }),
          { x, y: mobile ? undefined : 371, w, h: 126 },
        );
        if (!mobile)
          await measure(rows, 'Filters', page.getByRole('button', { name: 'Filtros' }), { h: 36 });
      } else if (screen === 'insights') {
        const stats = page.getByRole('group', { name: 'Resumen' });
        await measure(rows, 'Stats', stats, { x, y: mobile ? undefined : 191, w });
        await measure(rows, 'Completadas', page.getByTestId('insights-completed'), {
          x,
          y: mobile ? undefined : 191,
          w: mobile ? 166 : 192,
          h: 82,
        });
        await expect(page.getByTestId('insights-completed')).toContainText('24');
        await expect(page.getByTestId('insights-blocked')).toContainText('3');
        await expect(page.getByTestId('insights-progress')).toContainText('7');
        await expect(page.getByTestId('insights-verify')).toContainText('2');
      } else {
        const first = page.getByRole('button', { name: /Apariencia/ }).locator('..');
        await measure(rows, 'First row', first, { x, w, h: 53 });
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
            `../../../../docs/evidence/${frames[screen].dir}/reference/${label}.png`,
            import.meta.url,
          ),
        ),
        frames[screen][platform],
        mobile ? 32 : 45,
        VIEWPORTS[platform],
        name,
      );
      writeReport(
        `measurements-${label}`,
        `FEAT-006/007 ${label}`,
        rows,
        types,
        `Loaded fonts: ${(await loadedFonts(page)).faces.join(', ')}.`,
      );
      all.push(...rows.map((row) => ({ ...row, element: `${label}: ${row.element}` })));
    }
  }
  expect(all.filter(({ ok }) => !ok)).toEqual([]);
});

test('FEAT-006/007 resolves every theme before taking screenshots', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'both viewport sizes are set explicitly');
  test.setTimeout(180_000);
  const data = await seed(page);
  const paths: Record<Screen, string> = {
    'work-item': `/planning/${data.workspace}/${data.project}/features/${data.item}`,
    review: '/review',
    insights: '/insights',
    settings: '/settings',
  };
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
      for (const screen of Object.keys(paths) as Screen[]) {
        await page.goto(paths[screen]);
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
    writeFileSync(join(EVIDENCE_DIR, 'themes-feat-006-007.json'), JSON.stringify(report, null, 2));
});

test('FEAT-006/007 contain content under responsive text scaling', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'tests the width matrix explicitly');
  test.setTimeout(240_000);
  const { id: workspace } = await createWorkspace(page, 'Work text stress');
  const { id: project } = await createProject(page, workspace, 'A project with a very long name');
  const long = 'A work item with a long unbroken identifier abcdefghijklmnopqrstuvwxyz0123456789';
  const item = await createFeature(page, workspace, project, {
    title: long,
    description: long,
    kind: 'bug',
    status: 'verify',
    steps_to_reproduce: long,
  });
  await page.addInitScript((id) => localStorage.setItem('forge-active-workspace', id), workspace);
  const paths: Record<Screen, string> = {
    'work-item': `/planning/${workspace}/${project}/features/${item.id}`,
    review: '/review',
    insights: '/insights',
    settings: '/settings',
  };
  for (const width of [320, 360, 375, 390, 1120]) {
    await page.setViewportSize({ width, height: width < 720 ? 794 : 715 });
    for (const scale of [1, 1.5, 2]) {
      for (const screen of Object.keys(paths) as Screen[]) {
        await page.goto(paths[screen]);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await settle(page);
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
