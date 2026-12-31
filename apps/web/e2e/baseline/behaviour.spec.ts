// Ported from CoreFoundry packages-v1.3.0, scripts/shared-components.browser.test.mjs: the
// assertions about components that moved in F2. Computed styles, not pixels, so it runs in CI.
import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ viewport: { width: 1024, height: 768 }, contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'Sets its own viewports');
  await page.goto('/e2e/baseline/harness/behaviour.html');
  await page.getByTestId('primary-default').waitFor();
  await page.evaluate(() => document.fonts.ready);
});

const css = (locator: Locator, property: string) =>
  locator.evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name).trim(),
    property,
  );
const background = (page: Page, id: string) => css(page.getByTestId(id), 'background-color');
const spinner = (page: Page) =>
  page.getByTestId('feedback-loading').locator('[data-feedback-spinner]');
const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16)).join(', ')})`;

test('FeedbackStateV2 renders its four accessible states without horizontal overflow @baseline', async ({
  page,
}) => {
  for (const [state, role, title] of [
    ['loading', 'status', 'Loading projects'],
    ['empty', 'region', 'No projects yet'],
    ['error', 'alert', 'Could not load projects'],
    ['readOnly', 'region', 'Projects are read only'],
  ]) {
    const panel = page.getByTestId(`feedback-${state}`);
    await expect(panel).toHaveAttribute('role', role);
    await expect(panel).toHaveAttribute('aria-labelledby', /.+/);
    await expect(panel.locator('h3')).toHaveText(title);
  }
  await expect(page.getByTestId('feedback-loading')).not.toHaveAttribute('aria-busy');
  await expect(
    page.getByTestId('feedback-error').getByRole('button', { name: 'Retry' }),
  ).toHaveCount(1);
  await expect(spinner(page)).toHaveAttribute('aria-hidden', 'true');
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
});

test('FeedbackStateV2 follows scoped dynamic themes while V1 keeps its existing colors @baseline', async ({
  page,
}) => {
  const feedback = page.getByTestId('feedback-empty');
  const button = page.getByTestId('primary-default');
  const colors = async () => [
    await css(button, 'background-color'),
    await css(button, 'color'),
    await css(button, 'border-top-color'),
  ];
  const originalButton = await colors();
  expect(await css(feedback, 'background-color')).toBe(rgb(await css(feedback, '--cf-v2-surface')));

  for (const [mode, primary] of [
    ['light', '#3b5bdb'],
    ['dark', '#159b83'],
  ] as const) {
    const roles = await page.evaluate(
      ([themeMode, color]) => window.setFeedbackTheme(themeMode, color),
      [mode, primary] as const,
    );
    expect(await css(feedback, 'background-color')).toBe(rgb(roles.surface));
    expect(await css(feedback.locator('h3'), 'color')).toBe(rgb(roles.onSurface));
    expect(await css(page.getByTestId('feedback-error'), 'border-top-color')).toBe(
      rgb(roles.error),
    );
    expect(await css(page.getByTestId('feedback-readOnly'), 'border-top-color')).toBe(
      rgb(roles.warning),
    );
    expect(await css(spinner(page), 'border-top-color')).toBe(rgb(roles.primary));
    expect(await colors()).toEqual(originalButton);
  }
});

test('ThemeScope resolves nested surfaces without leaking into the surrounding page @baseline', async ({
  page,
}) => {
  const outer = await background(page, 'scope-outer-feedback');
  const inner = await background(page, 'scope-inner-feedback');
  expect(outer).not.toBe(inner);
  expect(await css(page.getByTestId('theme-outer'), 'color-scheme')).toBe('light');
  expect(await css(page.getByTestId('theme-inner'), 'color-scheme')).toBe('dark');
  const outerPanel = page.getByTestId('scope-outer-feedback');
  await expect(outerPanel.getByRole('heading', { level: 2 })).toHaveCount(1);
  expect(await css(outerPanel.getByRole('heading'), 'font-size')).toBe('16px');
  await page.evaluate(() => window.setFeedbackTheme('high-contrast', '#778899'));
  expect(await background(page, 'scope-outer-feedback')).toBe(outer);
  expect(await background(page, 'scope-inner-feedback')).toBe(inner);
  expect(await css(spinner(page), 'animation-name')).toBe('none');
});

test('Nested FeedbackStateV2 without a marker keeps its text at the panel padding @baseline', async ({
  page,
}) => {
  const offset = await page.getByTestId('nested-feedback').evaluate((panel) => {
    const style = getComputedStyle(panel);
    return (
      panel.querySelector('h3')!.getBoundingClientRect().left -
      panel.getBoundingClientRect().left -
      parseFloat(style.paddingLeft) -
      parseFloat(style.borderLeftWidth)
    );
  });
  expect(Math.abs(offset)).toBeLessThan(1);
});
