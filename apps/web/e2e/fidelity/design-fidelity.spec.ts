import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  EVIDENCE_DIR,
  contrastAudit,
  capture as shoot,
  compare,
  loadedFonts,
  measure,
  pinClock,
  seedReference,
  settle,
  typography,
  VIEWPORTS,
  writeReport,
  type Row,
  type TypeRow,
} from './support';

// DESIGN-DRIVEN-002: strict visual parity of the vertical slice against Figma
// `r10szKLgiIPVi2NBmbjTpm` (390:23, 390:180, 395:2048), measured, not eyeballed. The reference
// fixture reproduces only what the frames show; stress scenarios live in design-stress.spec.ts.
// Expected coordinates are the frames' auto-layout results (see docs/design/forge-0.2.0-visual-contract.md).

test.use({ locale: 'es-MX', timezoneId: 'America/Mexico_City' });
// Greyscale text antialiasing, like the Figma renderer, so ink weight is comparable.
test.use({ launchOptions: { args: ['--disable-lcd-text'] } });

test.describe('design fidelity @fidelity', () => {
  test.beforeEach(({ page }, info) => {
    void page;
    test.skip(info.project.name !== 'chromium-desktop', 'viewports are set explicitly');
  });

  test('FID-WIN Windows Today (Figma 390:23, page 1120x715)', async ({ page }) => {
    await pinClock(page);
    await seedReference(page);
    await page.setViewportSize(VIEWPORTS.windows);
    await page.goto('/');
    await settle(page);
    const rows: Row[] = [];
    const types: TypeRow[] = [];
    const sidebar = page.getByTestId('app-sidebar');
    const primary = sidebar.getByRole('navigation', { name: 'Primary navigation' });
    const projects = sidebar.getByRole('navigation', { name: 'Project navigation' });
    const m = (
      name: string,
      loc: Parameters<typeof measure>[2],
      e: Parameters<typeof measure>[3],
    ) => measure(rows, name, loc, e);

    // Sidebar 390:30: 224 px, padding 22/14/20, 7 px rhythm, 196 px items.
    await m('sidebar', sidebar, { x: 0, y: 0, w: 224, h: 684 });
    await m('FORGE mark', sidebar.locator('a[href="/"] > span').first(), {
      x: 14,
      y: 23,
      w: 32,
      h: 32,
    });
    const labels = ['Today', 'Inbox', 'Upcoming', 'Projects', 'Review', 'Insights'];
    for (const [i, label] of labels.entries()) {
      await m(`nav ${label}`, primary.getByRole('link', { name: new RegExp(`^${label}`) }), {
        x: 14,
        y: 90 + 44 * i,
        w: 196,
        h: 37,
      });
      await m(
        `nav ${label} icon`,
        primary
          .getByRole('link', { name: new RegExp(`^${label}`) })
          .locator('svg')
          .first(),
        {
          x: 24,
          y: 100 + 44 * i,
          w: 16,
          h: 16,
        },
      );
    }
    for (const [i, label] of ['FormiAI', 'AutoFund', 'CoreFoundry', 'Forge'].entries()) {
      // Names sort by the API; the frame lists three projects in creation order (register).
      void label;
      void i;
    }
    const projectLinks = projects.getByRole('link');
    expect(await projectLinks.count()).toBe(4);
    for (let i = 0; i < 4; i += 1) {
      await m(`project ${i + 1}`, projectLinks.nth(i), { x: 14, y: 391 + 39 * i, w: 196, h: 32 });
      await m(`project ${i + 1} icon`, projectLinks.nth(i).locator('svg').first(), {
        x: 24,
        y: 400 + 39 * i,
        w: 14,
        h: 14,
      });
    }
    await m('Settings', sidebar.getByRole('link', { name: 'Settings' }), {
      x: 14,
      y: 627,
      w: 196,
      h: 37,
    });
    await m(
      'Settings icon',
      sidebar.getByRole('link', { name: 'Settings' }).locator('svg').first(),
      {
        x: 24,
        y: 637,
        w: 16,
        h: 16,
      },
    );

    // Top tools 390:115 and the title block.
    const topbar = page.getByTestId('app-topbar');
    await m('top tools', topbar, { x: 225, y: 20, w: 895, h: 32 });
    await m('search icon', topbar.getByRole('button', { name: /^Search/ }).locator('svg'), {
      y: 28,
      w: 17,
      h: 17,
    });
    const main = page.getByRole('main');
    const h1 = main.getByRole('heading', { level: 1 });
    await m('title', h1, { x: 273, y: 70 });
    const capture = main.getByRole('form', { name: 'Quick capture' });
    await m('capture', capture, { x: 273, y: 146, w: 799, h: 46 });
    await m('capture plus', capture.locator('svg').first(), { x: 289, y: 160, w: 18, h: 18 });
    const sections = main.locator('[data-section]');
    expect(await sections.count()).toBe(2);
    await m('section 1', sections.nth(0), { x: 273, y: 210, w: 799, h: 148 });
    // The box of section 2 includes the divider above it and the 18 px after (Figma 390:149).
    await m('section 2', sections.nth(1), { x: 273, y: 376, w: 799, h: 167 });
    const rowsLoc = main.locator('[data-section] li');
    for (const [i, y] of [236, 298, 421, 483].entries()) {
      await m(`row ${i + 1}`, rowsLoc.nth(i), { x: 273, y, w: 799, h: 60 });
      await m(
        `row ${i + 1} circle`,
        rowsLoc.nth(i).locator('input[type="checkbox"] + span').first(),
        {
          x: 275,
          y: y + 20,
          w: 20,
          h: 20,
        },
      );
      await m(`row ${i + 1} title`, rowsLoc.nth(i).getByRole('link'), { x: 309 });
    }
    // The box includes the divider (390:166) and 18 px, then the 22 px row.
    await m('progress', main.getByTestId('daily-progress'), { x: 273, y: 561, w: 799, h: 41 });
    await m('progress icon', main.getByTestId('daily-progress').locator('svg').first(), {
      x: 273,
      y: 584,
      w: 14,
      h: 14,
    });
    const status = page.getByTestId('status-bar');
    await m('status bar', status, { x: 0, y: 684, w: 1120, h: 31 });

    // Typography (family, size, weight, line-height, letter-spacing).
    await typography(types, 'nav label', primary.getByRole('link', { name: /^Inbox/ }), 13, 500);
    await typography(
      types,
      'WORKSPACE',
      primary.getByRole('heading', { name: 'Workspace' }),
      10,
      600,
    );
    await typography(
      types,
      'PROJECTS',
      sidebar.getByRole('heading', { name: 'Projects' }),
      10,
      600,
    );
    await typography(types, 'project name', projectLinks.first(), 12, 500);
    await typography(types, 'title', h1, 30, 600);
    await typography(types, 'task title', rowsLoc.first().getByRole('link'), 14, 500);
    await typography(types, 'section heading', sections.first().getByRole('heading'), 11, 600);
    await typography(
      types,
      'task project',
      rowsLoc.first().locator('span[class*=secondary]'),
      11,
      400,
    );
    await typography(types, 'progress text', main.getByTestId('daily-progress'), 12, 400);
    await typography(types, 'status text', status.getByRole('button'), 11, 400);

    const fonts = await loadedFonts(page);
    await shoot(page, 'windows-today');
    await compare(page, 'windows', 'windows-today');
    writeReport(
      'measurements-windows-today',
      'Windows Today (390:23) measured against the frame',
      rows,
      types,
      `Fonts loaded (document.fonts): ${fonts.faces.join('; ')}\n\nFamilies and weights used by rendered text: ${fonts.used.join('; ')}\n`,
    );
    expect(
      rows.filter((r) => !r.ok),
      JSON.stringify(
        rows.filter((r) => !r.ok),
        null,
        1,
      ),
    ).toEqual([]);
    expect(
      types.filter((t) => !t.ok),
      JSON.stringify(
        types.filter((t) => !t.ok),
        null,
        1,
      ),
    ).toEqual([]);

    await sidebar.getByTestId('sidebar-toggle').click();
    await expect(page.getByTestId('app-shell-grid')).toHaveAttribute(
      'data-sidebar-collapsed',
      'true',
    );
    expect((await sidebar.boundingBox())?.width).toBe(72);
    await shoot(page, 'windows-today-collapsed');
  });

  test('FID-ANDROID Android Today and More (Figma 390:180, 395:2048, page 390x794)', async ({
    page,
  }) => {
    await pinClock(page);
    await seedReference(page, 'Workspace Android');
    await page.setViewportSize(VIEWPORTS.android);
    await page.goto('/');
    await settle(page);
    const rows: Row[] = [];
    const types: TypeRow[] = [];
    const m = (
      name: string,
      loc: Parameters<typeof measure>[2],
      e: Parameters<typeof measure>[3],
    ) => measure(rows, name, loc, e);

    const header = page.getByRole('banner', { name: 'Workspace controls' });
    await m('header', header, { x: 0, y: 0, w: 390, h: 59 });
    await m('FORGE mark', header.locator('a[href="/"] > span').first(), {
      x: 24,
      y: 13,
      w: 32,
      h: 32,
    });
    const circle = header
      .getByRole('button', { name: /^Workspace:/ })
      .locator('span')
      .first();
    await m('workspace circle', circle, { x: 336, y: 14, w: 30, h: 30 });
    const main = page.getByRole('main');
    const h1 = main.getByRole('heading', { level: 1 });
    await m('title', h1, { x: 24, y: 81 });
    const capture = main.getByRole('form', { name: 'Quick capture' });
    await m('capture', capture, { x: 24, y: 152, w: 342, h: 48 });
    await m('capture plus', capture.locator('svg').first(), { x: 40, y: 167, w: 18, h: 18 });
    const sections = main.locator('[data-section]');
    await m('section 1', sections.nth(0), { x: 24, y: 216, w: 342, h: 152 });
    await m('section 2', sections.nth(1), { x: 24, y: 384, w: 342, h: 169 });
    const rowsLoc = main.locator('[data-section] li');
    for (const [i, y] of [242, 306, 427, 491].entries()) {
      await m(`row ${i + 1}`, rowsLoc.nth(i), { x: 24, y, w: 342, h: 62 });
      await m(
        `row ${i + 1} touch target`,
        rowsLoc.nth(i).locator('input[type="checkbox"]').first(),
        { x: 24, y: y + 9, w: 44, h: 44 },
      );
      await m(
        `row ${i + 1} circle`,
        rowsLoc.nth(i).locator('input[type="checkbox"] + span').first(),
        { x: 36, y: y + 21, w: 20, h: 20 },
      );
      await m(`row ${i + 1} title`, rowsLoc.nth(i).getByRole('link'), { x: 80 });
    }
    await m('progress', main.getByTestId('daily-progress'), { x: 24, y: 569, w: 342, h: 37 });
    const fab = page.getByRole('button', { name: 'New task' });
    await m('FAB', fab, { x: 318, y: 661, w: 48, h: 48 });
    await m('FAB plus', fab.locator('svg'), { x: 331, y: 674, w: 22, h: 22 });
    const bar = page.getByTestId('bottom-navigation');
    await m('bottom bar', bar, { x: 0, y: 723, w: 390, h: 71 });
    const cells = bar.getByRole('link');
    for (const [i, name] of ['Today', 'Inbox', 'Upcoming', 'Projects', 'More'].entries()) {
      await m(`bar ${name}`, cells.nth(i), { x: 20 + 70 * i, y: 731, w: 70, h: 56 });
      await m(`bar ${name} icon`, cells.nth(i).locator('svg').first(), {
        x: 45 + 70 * i,
        y: 740,
        w: 20,
        h: 20,
      });
    }
    await typography(types, 'title', h1, 28, 600);
    await typography(types, 'task title', rowsLoc.first().getByRole('link'), 14, 500);
    await typography(types, 'bar label', cells.nth(1), 10, 500);
    await typography(types, 'progress text', main.getByTestId('daily-progress'), 11, 400);
    const fonts = await loadedFonts(page);
    await shoot(page, 'android-today');
    await compare(page, 'android', 'android-today');
    writeReport(
      'measurements-android-today',
      'Android Today (390:180) measured against the frame',
      rows,
      types,
      `Fonts loaded (document.fonts): ${fonts.faces.join('; ')}\n`,
    );
    expect(
      rows.filter((r) => !r.ok),
      JSON.stringify(
        rows.filter((r) => !r.ok),
        null,
        1,
      ),
    ).toEqual([]);
    expect(
      types.filter((t) => !t.ok),
      JSON.stringify(
        types.filter((t) => !t.ok),
        null,
        1,
      ),
    ).toEqual([]);

    // More (395:2048).
    await bar.getByRole('link', { name: 'More' }).click();
    const more = page.getByTestId('more-view');
    await expect(more).toBeVisible();
    await settle(page);
    const mrows: Row[] = [];
    const mtypes: TypeRow[] = [];
    const mm = (
      name: string,
      loc: Parameters<typeof measure>[2],
      e: Parameters<typeof measure>[3],
    ) => measure(mrows, name, loc, e);
    await mm('title', more.getByRole('heading', { level: 1 }), { x: 24, y: 79 });
    await mm('WORKSPACE label', more.getByRole('heading', { name: 'Workspace' }), {
      x: 24,
      y: 146,
      w: 342,
      h: 24,
    });
    const items = more.locator('ul > li');
    for (const [i, y] of [182, 247, 312].entries()) {
      await mm(`row ${i + 1}`, items.nth(i), { x: 24, y, w: 342, h: 53 });
    }
    for (const i of [0, 2]) {
      await mm(`row ${i + 1} chevron`, items.nth(i).locator('svg'), {
        x: 350,
        y: [182, 247, 312][i] + 18.5,
        w: 16,
        h: 16,
      });
    }
    await mm('STORAGE label', more.getByRole('heading', { name: 'Storage' }), {
      x: 24,
      y: 390,
      w: 342,
      h: 24,
    });
    await mm('provider row', more.getByTestId('more-storage'), { x: 24, y: 426, w: 342, h: 40 });
    await mm('provider icon', more.getByTestId('more-storage').locator('svg'), {
      x: 24,
      y: 437,
      w: 18,
      h: 18,
    });
    await mm('tag', more.getByTestId('more-storage').locator('span[class*=tag]'), {
      y: 434,
      h: 24,
    });
    await typography(mtypes, 'title', more.getByRole('heading', { level: 1 }), 28, 600);
    await typography(mtypes, 'row title', items.first().locator('[class*=title]'), 13, 500);
    await typography(mtypes, 'row detail', items.first().locator('[class*=secondary]'), 11, 400);
    await typography(mtypes, 'provider', more.getByTestId('more-storage'), 13, 500);
    await shoot(page, 'android-more');
    await compare(page, 'more', 'android-more');
    writeReport(
      'measurements-android-more',
      'Android More (395:2048) measured against the frame',
      mrows,
      mtypes,
    );
    expect(
      mrows.filter((r) => !r.ok),
      JSON.stringify(
        mrows.filter((r) => !r.ok),
        null,
        1,
      ),
    ).toEqual([]);
    expect(
      mtypes.filter((t) => !t.ok),
      JSON.stringify(
        mtypes.filter((t) => !t.ok),
        null,
        1,
      ),
    ).toEqual([]);
  });

  test('FID-THEMES Dark, Light and High contrast: effective theme and real contrast', async ({
    page,
  }) => {
    await pinClock(page);
    await seedReference(page, 'Workspace Themes');
    await page.setViewportSize(VIEWPORTS.windows);
    await page.goto('/settings');
    await settle(page);
    const luminance = (rgb: string) => {
      const [r, g, b] = (rgb.match(/\d+(\.\d+)?/g) ?? []).map(Number);
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    };
    const effective = () =>
      page.evaluate(() => {
        const shell = document.querySelector<HTMLElement>('[data-testid="application-shell"]')!;
        const sidebar = document.querySelector<HTMLElement>('[data-testid="app-sidebar"]')!;
        return {
          v1Theme: shell.dataset.theme,
          cfMode: document.documentElement.dataset.cfThemeMode,
          v2Surface: getComputedStyle(shell).getPropertyValue('--cf-v2-surface').trim(),
          sidebarBg: getComputedStyle(sidebar).backgroundColor,
          sidebarText: getComputedStyle(sidebar).color,
        };
      });
    const lines = [
      '# Theme evidence: effective mode and contrast of the slice',
      '',
      'Themes are chosen in Settings (the real mechanism); the effective CoreFoundry mode and computed colours are read before each capture. Text must reach 4.5:1 (Dark, Light) and 7:1 (High contrast); High contrast control outlines must reach 3:1. Dark and Light outlines follow the frame #30363d border token and are listed, not asserted (see the register).',
      '',
    ];
    const failures: string[] = [];
    for (const mode of ['dark', 'light', 'high-contrast'] as const) {
      await page.setViewportSize(VIEWPORTS.windows);
      await page.goto('/settings');
      await settle(page);
      await page.getByRole('button', { name: /Appearance/ }).click();
      await page.getByRole('combobox', { name: 'Theme' }).selectOption(mode);
      await page.keyboard.press('Escape');
      const state = await effective();
      expect(state.cfMode, `${mode}: effective CoreFoundry mode`).toBe(mode);
      expect(state.v1Theme).toBe(mode === 'light' ? 'light' : 'dark');
      if (mode === 'light') expect(luminance(state.sidebarBg)).toBeGreaterThan(0.8);
      if (mode === 'high-contrast') expect(state.v2Surface).toBe('#000000');
      lines.push(`## ${mode}`, '', `Effective: ${JSON.stringify(state)}`, '');
      const views: Array<[string, () => Promise<void>]> = [
        [
          'windows-today',
          async () => {
            await page
              .getByTestId('app-sidebar')
              .getByRole('link', { name: /^Today/ })
              .click();
          },
        ],
        [
          'android-today',
          async () => {
            await page.setViewportSize(VIEWPORTS.android);
          },
        ],
        [
          'android-more',
          async () => {
            await page.getByTestId('bottom-navigation').getByRole('link', { name: 'More' }).click();
            await expect(page.getByTestId('more-view')).toBeVisible();
          },
        ],
      ];
      for (const [view, go] of views) {
        await go();
        await settle(page);
        // Let colour transitions finish so the audit never samples a mid-blend state.
        await page.waitForTimeout(400);
        expect((await effective()).cfMode).toBe(mode);
        await shoot(page, `${view}-${mode}`);
        const rows = await contrastAudit(page, '[data-testid="application-shell"]');
        const textMin = mode === 'high-contrast' ? 7 : 4.5;
        const bad = rows.filter((r) =>
          r.element === 'outline' ? mode === 'high-contrast' && r.ratio < 3 : r.ratio < textMin,
        );
        const outlines = rows
          .filter((r) => r.element === 'outline')
          .map((r) => `${r.text} ${r.ratio}:1`);
        lines.push(
          `### ${view}`,
          '',
          `Text elements audited: ${rows.filter((r) => r.element !== 'outline').length}; lowest text ratio ${Math.min(...rows.filter((r) => r.element !== 'outline').map((r) => r.ratio))}:1. Outlines: ${outlines.join('; ') || 'none'}.`,
          '',
        );
        for (const r of bad)
          failures.push(
            `${mode} ${view}: ${r.element} "${r.text}" ${r.fg} on ${r.bg} = ${r.ratio}:1`,
          );
      }
    }
    if (EVIDENCE_DIR) {
      mkdirSync(EVIDENCE_DIR, { recursive: true });
      writeFileSync(join(EVIDENCE_DIR, 'themes-contrast.md'), lines.join('\n'));
    }
    expect(failures, failures.join('\n')).toEqual([]);
  });
});
