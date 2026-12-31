// V2 contract of the components Forge uses, adapted from CoreFoundry packages-v1.3.0,
// packages/ui/scripts/ui-playground.browser.test.mjs. Computed styles and geometry, not pixels, so
// it runs in CI, where the Windows screenshot baselines do not.
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 }, contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'Sets its own viewports');
  await page.goto('/e2e/baseline/harness/v2.html');
  await page.getByTestId('text-md').waitFor();
  await page.evaluate(() => document.fonts.ready);
});

const style = (page: Page, id: string, property: string, after = false) =>
  page.getByTestId(id).evaluate(
    (element, [name, sibling]) => {
      const target = sibling ? element.nextElementSibling! : element;
      return getComputedStyle(target).getPropertyValue(name as string);
    },
    [property, after] as const,
  );

/** The computed `rgb()` of a semantic role of the theme applied to `main`. */
const role = (page: Page, name: string) =>
  page.locator('main').evaluate((main, token) => {
    const probe = main.appendChild(document.createElement('span'));
    probe.style.color = `var(--cf-v2-${token})`;
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, name);

for (const mode of ['light', 'dark', 'high-contrast'] as const) {
  test(`V2 controls and surfaces follow the ${mode} theme roles @baseline`, async ({ page }) => {
    await page.evaluate((value) => window.setTheme(value), mode);
    for (const [id, property, name, sibling] of [
      ['text-md', 'background-color', 'surface-container', false],
      ['text-invalid', 'outline-color', 'error', false],
      ['text-disabled', 'background-color', 'disabled', false],
      ['checkbox-checked', 'background-color', 'action-primary', true],
      ['switch-on', 'background-color', 'action-primary', true],
      ['card-default', 'background-color', 'surface-container', false],
      ['card-outlined', 'background-color', 'surface', false],
      ['badge-primary', 'background-color', 'action-primary', false],
    ] as const) {
      const expected = await role(page, name);
      await expect
        .poll(() => style(page, id, property, sibling), { message: `${id} ${property}` })
        .toBe(expected);
    }
  });
}

test('V2 form controls keep their size geometry @baseline', async ({ page }) => {
  for (const [size, height] of [
    ['sm', '32px'],
    ['md', '40px'],
    ['lg', '48px'],
  ]) {
    expect(await style(page, `text-${size}`, 'height')).toBe(height);
    expect(await style(page, `select-${size}`, 'height')).toBe(height);
  }
});

test('DialogV2 sizes, dismissal, focus return and phone viewport @baseline', async ({ page }) => {
  for (const [size, width] of [
    ['sm', '350px'],
    ['md', '445px'],
    ['lg', '560px'],
  ]) {
    await page.getByTestId(`dialog-${size}-open`).click();
    await expect(page.getByTestId(`dialog-${size}`)).toBeVisible();
    expect(await style(page, `dialog-${size}`, 'width')).toBe(width);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId(`dialog-${size}`)).toBeHidden();
    await expect(page.getByTestId(`dialog-${size}-open`)).toBeFocused();
  }

  await page.getByTestId('dialog-locked-open').click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-locked')).toBeVisible();
  await page.getByTestId('dialog-locked').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByTestId('dialog-locked')).toBeHidden();

  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByTestId('dialog-lg-open').click();
  const box = (await page.getByTestId('dialog-lg').boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
});

test('TooltipV2 placements and DropdownMenuV2 keyboard selection @baseline', async ({ page }) => {
  for (const placement of ['top', 'bottom', 'left', 'right']) {
    await page.getByTestId(`tooltip-${placement}-trigger`).hover();
    await expect(page.getByTestId(`tooltip-${placement}`)).toBeVisible();
    await expect(page.getByTestId(`tooltip-${placement}`)).toHaveAttribute(
      'data-placement',
      placement,
    );
    await page.mouse.move(0, 0);
    await expect(page.getByTestId(`tooltip-${placement}`)).toBeHidden();
  }
  await page.getByTestId('menu-trigger').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('menu-result')).toHaveText('duplicate');
  await expect(page.getByTestId('menu-trigger')).toBeFocused();
});
