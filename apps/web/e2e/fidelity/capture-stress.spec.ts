import { expect, test, type Page } from '@playwright/test';
import { createFeature, createProject, createWorkspace } from '../support/api';
import { capture, pinClock, settle } from './support';

async function scaleText(page: Page, factor: number) {
  await page.evaluate((multiplier) => {
    const elements = [...document.querySelectorAll<HTMLElement>('body *')];
    const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
    elements.forEach((element, i) =>
      element.style.setProperty('font-size', `${sizes[i] * multiplier}px`, 'important'),
    );
    window.dispatchEvent(new Event('resize'));
  }, factor);
}

test('FEAT-003B/004 responsive text and keyboard stress @fidelity', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'Exercises each width explicitly');
  test.setTimeout(120_000);
  await pinClock(page);
  const workspace = await createWorkspace(page, 'Responsive test workspace');
  const inbox = await createProject(page, workspace.id, 'Inbox');
  const project = await createProject(page, workspace.id, 'Exploration and verification');
  const longTitle = 'Examine the behavior of especially long task titles in tight compositions';
  await createFeature(page, workspace.id, inbox.id, { title: longTitle, kind: 'story' });
  await createFeature(page, workspace.id, project.id, {
    title: longTitle,
    kind: 'story',
    due_date: '2026-12-04',
  });
  await page.addInitScript(
    (id) => localStorage.setItem('forge-active-workspace', id),
    workspace.id,
  );

  for (const width of [320, 360, 375, 390, 1120]) {
    await page.setViewportSize({ width, height: width < 720 ? 794 : 715 });
    for (const scale of [1, 1.5, 2]) {
      for (const [name, path] of [
        ['inbox', '/inbox'],
        ['new-task', '/inbox/new'],
        ['upcoming', '/upcoming'],
      ]) {
        const scenario = `${name}, ${width}px, ${scale}×`;
        await page.goto(path);
        const view = page.getByTestId(`${name}-page`);
        await expect(view).toBeVisible();
        await settle(page);
        await scaleText(page, scale);
        expect
          .soft(await page.evaluate(() => document.documentElement.scrollWidth), scenario)
          .toBeLessThanOrEqual(width);
        if (name === 'inbox') {
          await view.getByRole('button', { name: 'New task' }).focus();
          await expect(view.getByRole('button', { name: 'New task' })).toBeFocused();
        } else if (name === 'new-task') {
          const input = view.getByLabel('Title', { exact: true });
          await expect(input).toBeFocused();
          await input.fill(longTitle);
          await page.keyboard.press('Tab');
          await expect(view.getByLabel('Notes (optional)')).toBeFocused();
        } else {
          const calendar = view.getByRole('grid');
          const days = calendar.getByRole('button');
          expect(
            await days.evaluateAll((buttons) =>
              buttons.every((b) => {
                const box = b.getBoundingClientRect();
                return box.width >= 24 && box.height >= 24;
              }),
            ),
            scenario,
          ).toBe(true);
          if (width < 720) {
            const arrows = await Promise.all(
              ['Previous month', 'Next month'].map((label) =>
                view.getByRole('button', { name: label }).boundingBox(),
              ),
            );
            expect(arrows.every((box) => box && box.width >= 44 && box.height >= 44)).toBe(true);
            expect(arrows[0]!.x + arrows[0]!.width).toBeLessThanOrEqual(arrows[1]!.x);
          }
          const current = calendar.locator('button[aria-current=date]');
          await expect(calendar.locator('button[tabindex="0"]')).toHaveCount(1);
          await current.focus();
          await page.keyboard.press('ArrowRight');
          const next = calendar.getByRole('button', { name: /December 4.*1 task/ });
          await expect(next).toBeFocused();
          await page.keyboard.press('Enter');
          await expect(calendar.locator('[aria-selected=true]').getByRole('button')).toBeFocused();
          await expect(view.getByRole('link', { name: longTitle })).toBeVisible();
          await page.keyboard.press('PageDown');
          await expect(calendar.locator('button[tabindex="0"]')).toBeFocused();
        }
        if (scale === 2 && [320, 1120].includes(width)) {
          await capture(page, `stress-chromium-${name}-${width}-text-2x`);
        }
      }
    }
  }
});
