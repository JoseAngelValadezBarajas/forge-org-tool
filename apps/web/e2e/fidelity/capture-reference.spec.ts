import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { createFeature, createProject, createWorkspace } from '../support/api';
import {
  EVIDENCE_DIR,
  VIEWPORTS,
  capture,
  compareFrame,
  contrastAudit,
  loadedFonts,
  measure,
  pinClock,
  settle,
  typography,
  writeReport,
  type Row,
  type TypeRow,
} from './support';

const folder = new URL(
  '../../../../docs/evidence/feat-004-capture-upcoming/reference/',
  import.meta.url,
);
const frames = [
  { route: '/inbox', name: 'inbox', windows: '394:121', android: '394:262' },
  { route: '/inbox/new', name: 'new-task', windows: '394:349', android: '394:494' },
  { route: '/upcoming', name: 'upcoming', windows: '394:586', android: '394:848' },
] as const;
const titles = ['Evaluar nuevo componente', 'Mejorar carga inicial'];
const agenda = [
  ['CoreFoundry', 'Certificar release', '2026-12-04'],
  ['Forge', 'Revisar roadmap', '2026-12-07'],
  ['FormiAI', 'Evaluar resultados', '2026-12-09'],
];
const draft = {
  title: 'Revisar integración de paquetes',
  notes: 'Validar actualización del Theme Engine.',
};

test.use({
  locale: 'es-MX',
  timezoneId: 'America/Mexico_City',
  launchOptions: { args: ['--disable-lcd-text'] },
});

async function setup(page: Page) {
  await pinClock(page);
  const workspace = await createWorkspace(page, 'Certification fixture');
  const inbox = await createProject(page, workspace.id, 'Inbox');
  for (const title of titles) {
    await createFeature(page, workspace.id, inbox.id, { title, kind: 'story' });
  }
  for (const [project, title, due_date] of agenda) {
    const { id } = await createProject(page, workspace.id, project);
    await createFeature(page, workspace.id, id, { title, due_date, kind: 'story' });
  }
  await createProject(page, workspace.id, 'AutoFund');
  await page.addInitScript(
    (id) => localStorage.setItem('forge-active-workspace', id),
    workspace.id,
  );
  return { workspace, inbox };
}

async function measureFrame(page: Page, name: string, mobile: boolean) {
  const rows: Row[] = [];
  const types: TypeRow[] = [];
  const h1 = page.getByRole('heading', { level: 1 });
  const x = mobile ? 24 : 273;
  const y = mobile ? 146 : 142;
  const w = mobile ? 342 : 799;
  await measure(rows, 'Heading', h1, { x, y: mobile ? 79 : 68, h: mobile ? 34 : 36 });
  await typography(types, 'Heading', h1, mobile ? 28 : 30, 600);
  if (name === 'inbox') {
    await measure(rows, 'Quick capture', page.getByRole('form', { name: 'Quick capture' }), {
      x,
      y,
      w,
      h: 46,
    });
    const list = page.getByRole('region', { name: /Unorganized/ });
    const rowY = mobile ? 241 : 245;
    for (const [index, title] of titles.entries()) {
      const link = list.getByRole('link', { name: title, exact: true });
      await expect(link).toBeVisible();
      await measure(rows, title, link.locator('xpath=ancestor::li'), {
        x,
        y: rowY + index * (mobile ? 74 : 76),
        w,
        h: mobile ? 62 : 60,
      });
      await typography(types, title, link, 14, 500);
    }
    await measure(
      rows,
      'Organize button height',
      page.getByRole('button', { name: 'Organize all tasks' }),
      { h: 36 },
    );
  } else if (name === 'new-task') {
    const fields = ['Title', 'Notes (optional)', 'Project', 'Date'];
    for (const [index, label] of fields.entries()) {
      const control = page.getByLabel(label, { exact: true });
      const positions = mobile ? [164, 236, 308, 378] : [175, 245, 315, 315];
      const fieldX = mobile ? 24 : index === 3 ? 679 : 288;
      await measure(rows, label, control, {
        x: fieldX,
        y: positions[index],
        w: mobile ? 342 : index < 2 ? 771 : 379,
        h: index < 2 ? 42 : 40,
      });
      await typography(
        types,
        label,
        page.locator('label').filter({ hasText: label }).first(),
        11,
        500,
      );
      await typography(types, `${label} value`, control, 13, 400);
    }
    await measure(
      rows,
      'Capture task',
      page.getByRole('button', { name: 'Capture task' }),
      mobile ? { x, y: 458, w, h: 36 } : { y: 368, h: 36 },
    );
    if (!mobile)
      await measure(rows, 'Editor', page.getByRole('form', { name: 'New task' }), {
        x,
        y,
        w,
        h: 280,
      });
  } else {
    const calendar = page.getByTestId('calendar');
    const grid = calendar.getByRole('grid');
    await measure(rows, 'Calendar', calendar, {
      x,
      y,
      w: mobile ? 342 : 525,
      h: mobile ? 232 : 382,
    });
    await measure(rows, 'First interactive day', grid.getByRole('button').first(), {
      x,
      y: y + 60,
      w: mobile ? 48 : 75,
      h: mobile ? 32 : 62,
    });
    const region = page.getByRole('region', { name: 'Upcoming days' });
    for (const [index, [, title]] of agenda.entries()) {
      const link = region.getByRole('link', { name: title, exact: true });
      await expect(link).toBeVisible();
      await measure(rows, title, link.locator('xpath=ancestor::li'), {
        x: mobile ? x : 824,
        y: mobile ? 427 + index * 74 : 177 + index * 79,
        w: mobile ? w : 248,
        h: mobile ? 62 : 69,
      });
      await typography(types, title, link, mobile ? 14 : 13, 500);
    }
    await typography(types, 'Calendar month', calendar.getByRole('heading'), 16, 600);
  }
  return { rows, types };
}

test('FEAT-003B/004 populated Figma comparisons and effective themes @fidelity', async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== 'chromium-desktop',
    'Uses both reference viewport dimensions explicitly',
  );
  test.setTimeout(120_000);
  const { workspace, inbox } = await setup(page);
  const themeReport = [];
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
    await page.getByRole('button', { name: /Appearance/ }).click();
    await page.getByRole('combobox', { name: 'Theme' }).selectOption(preference);
    await expect(page.getByRole('combobox', { name: 'Theme' })).toHaveValue(preference);
    await page.keyboard.press('Escape');
    for (const platform of ['windows', 'android'] as const) {
      const viewport = VIEWPORTS[platform];
      const mobile = platform === 'android';
      await page.setViewportSize(viewport);
      for (const frame of frames) {
        await page.goto(frame.route);
        await expect(page.getByTestId(`${frame.name}-page`)).toBeVisible();
        await settle(page);
        const effective = preference === 'system' ? scheme : preference;
        await expect(page.locator('html')).toHaveAttribute('data-cf-theme-mode', effective);
        await expect(page.getByTestId('application-shell')).toHaveAttribute(
          'data-theme',
          effective === 'light' ? 'light' : 'dark',
        );
        if (frame.name === 'new-task') {
          const input = page.getByLabel('Title', { exact: true });
          await expect(input).toBeFocused();
          await input.fill(draft.title);
          const notes = page.getByLabel('Notes (optional)');
          await notes.fill(draft.notes);
          await notes.blur();
        }
        const theme = preference === 'system' ? `system-${scheme}` : preference;
        const name = `chromium-${frame.name}-${platform}-${theme}`;
        await capture(page, name);
        const scope = `[data-testid="${frame.name}-page"]`;
        const contrast = await contrastAudit(page, scope);
        const styles = await page.locator(scope).evaluate((el) =>
          [...el.querySelectorAll('input, textarea, select, [type=submit]')].map((node) => {
            const css = getComputedStyle(node);
            return {
              control: node.tagName,
              foreground: css.color,
              background: css.backgroundColor,
              border: css.borderColor,
              radius: css.borderRadius,
            };
          }),
        );
        themeReport.push({ platform, preference, effective, route: frame.route, contrast, styles });
        if (preference === 'dark') {
          const { rows, types } = await measureFrame(page, frame.name, mobile);
          const node = frame[platform];
          writeReport(
            `measurements-${frame.name}-${platform}`,
            `Figma ${node} · ${frame.name} ${platform}`,
            rows,
            types,
            `Loaded fonts: \`${JSON.stringify(await loadedFonts(page))}\``,
          );
          await compareFrame(
            page,
            fileURLToPath(new URL(`figma-${node.replace(':', '-')}.png`, folder)),
            node,
            mobile ? 32 : 45,
            viewport,
            name,
          );
        }
      }
    }
  }
  await page.goto('/inbox/new');
  await page.getByLabel('Title', { exact: true }).fill(draft.title);
  await page.getByLabel('Notes (optional)').fill(draft.notes);
  await page.getByRole('button', { name: 'Capture task' }).click();
  await expect(page).toHaveURL(/\/inbox$/);
  const request = await page.request.get(
    `/api/v1/workspaces/${workspace.id}/projects/${inbox.id}/features`,
  );
  expect(request.ok()).toBe(true);
  expect(await request.json()).toContainEqual(expect.objectContaining(draft));
  if (EVIDENCE_DIR)
    writeFileSync(join(EVIDENCE_DIR, 'themes.json'), JSON.stringify(themeReport, null, 2));
});
