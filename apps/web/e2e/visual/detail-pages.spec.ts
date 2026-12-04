import { expect, test, type Locator, type Page } from '@playwright/test';

async function seed(page: Page) {
  async function post(path: string, data: unknown) {
    const response = await page.request.post(path, { data });
    expect(response.status(), await response.text()).toBe(201);
    return response.json();
  }
  const workspace = await post('/api/v1/workspaces', { name: `Personal ${Date.now()}` });
  const project = await post(`/api/v1/workspaces/${workspace.id}/projects`, { name: 'FormiAI' });
  const root = `/api/v1/workspaces/${workspace.id}/projects/${project.id}`;
  for (const name of ['computer-vision', 'ml-research', 'tracking']) {
    await post(`/api/v1/workspaces/${workspace.id}/tags`, { name, color: '#6b7280' });
  }
  const epic = await post(`${root}/epics`, {
    title: 'Detection Research',
    description: 'Build reliable ant detection: models, datasets and validation.',
    priority: 'high',
    tags: ['computer-vision'],
  });
  const story = await post(`${root}/features`, {
    epic_id: epic.id,
    title: 'Improve detector V2 accuracy',
    kind: 'story',
    description:
      'Improve detection accuracy on dense ant scenes while preserving inference speed. Evaluate precision, recall and edge cases before promotion.',
    priority: 'high',
    status: 'in_progress',
    tags: ['computer-vision', 'ml-research'],
    notes:
      'Latest experiment shows improvements in crowded frames. Compare against V2-E2 and attach evaluation observations here.',
  });
  for (const [index, description] of [
    'AP improves against the baseline on blind data',
    'False positives remain below the agreed threshold',
    'Dense-scene benchmark is documented',
  ].entries()) {
    await post(`${root}/features/${story.id}/acceptance-criteria`, {
      description,
      satisfied: index < 2,
      position: index,
    });
  }
  for (const [index, title] of [
    'Review model outputs',
    'Compare metrics with GT',
    'Produce benchmark report',
  ].entries()) {
    await post(`${root}/features/${story.id}/tasks`, {
      title,
      status: index === 0 ? 'done' : 'todo',
      position: index,
    });
  }
  const gpuStory = await post(`${root}/features`, {
    title: 'GPU batch inference',
    kind: 'story',
    status: 'ready',
    epic_id: epic.id,
    tags: ['CUDA'],
  });
  for (let index = 0; index < 3; index += 1) {
    await post(`${root}/features/${gpuStory.id}/acceptance-criteria`, {
      description: `Synthetic acceptance criterion ${index + 1}`,
      satisfied: index < 2,
      position: index,
    });
  }
  const bug = await post(`${root}/features`, {
    epic_id: epic.id,
    title: 'Bounding boxes drift during playback',
    kind: 'bug',
    priority: 'high',
    status: 'verify',
    bug_severity: 'high',
    tags: ['tracking'],
    steps_to_reproduce:
      'Load an analyzed video with tracking enabled\nJump between timeline segments repeatedly\nObserve bounding boxes after seeking',
    actual_result:
      'Bounding boxes lag behind moving ants after seeking, causing visible misalignment.',
    expected_result: 'Overlays stay synchronized with the current frame and tracking positions.',
    notes: 'Observed in Chromium and the installed Desktop app. Investigate frame timing.',
  });
  for (const [title, kind, status] of [
    ['Dense-scene labeling', 'story', 'backlog'],
    ['Bounding box drift', 'bug', 'backlog'],
    ['Baseline dataset', 'story', 'done'],
  ]) {
    await post(`${root}/features`, {
      title,
      kind,
      status,
      epic_id: epic.id,
      tags: [],
      ...(title === 'Bounding box drift' ? { priority: 'high' } : {}),
    });
  }
  const path = `/planning/${workspace.id}/${project.id}`;
  return { root, path, epic, story, bug };
}

async function geometry(
  locator: Locator,
  expected: Partial<{ x: number; y: number; width: number; height: number }>,
) {
  await expect(locator).toBeVisible();
  const actual = await locator.boundingBox();
  expect(actual).not.toBeNull();
  await test.info().attach(`geometry-${locator.toString()}`, {
    body: JSON.stringify({ expected, actual }),
    contentType: 'application/json',
  });
  for (const dimension of ['x', 'y', 'width', 'height'] as const) {
    if (expected[dimension] === undefined) continue;
    expect(Math.round(actual![dimension]), `${dimension}: ${JSON.stringify(actual)}`).toBe(
      expected[dimension],
    );
  }
}

async function noOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
    scrollLeft: document.documentElement.scrollLeft,
    board: document
      .querySelector('[data-testid="project-epic-board"], [data-testid="epic-work-item-board"]')
      ?.getBoundingClientRect()
      .toJSON(),
  }));
  expect(metrics.scrollWidth, JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.innerWidth);
}

test.beforeEach(async ({ page }, info) => {
  await page.setViewportSize(
    info.project.name === 'chromium-mobile'
      ? { width: 390, height: 844 }
      : { width: 1440, height: 960 },
  );
});

test('UX-03 exact Epic board geometry, type filtering and durable status move @visual', async ({
  page,
}, info) => {
  const { path, root, epic, story } = await seed(page);
  await page.goto(`${path}/epics/${epic.id}`);
  await expect(page.getByRole('heading', { name: 'Board', exact: true })).toBeVisible();
  await expect(page.getByRole('main')).toContainText(epic.title);
  if (info.project.name === 'chromium-desktop') {
    await geometry(page.getByRole('heading', { name: 'Board', exact: true }), { x: 249, y: 68 });
    await geometry(page.getByTestId('epic-work-item-board'), { x: 249, y: 194, width: 1167 });
    await expect(page.getByTestId('epic-work-item-board')).toHaveCSS('overflow-x', 'auto');
    const columnWidths = await page
      .getByTestId(/^kanban-column-/)
      .evaluateAll((columns) => columns.map((column) => column.getBoundingClientRect().width));
    expect(Math.max(...columnWidths) - Math.min(...columnWidths)).toBeLessThan(2);
    await page.getByRole('combobox', { name: 'Work Item type' }).selectOption('bug');
    await expect(page.getByRole('link', { name: story.title, exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Bounding box drift', exact: true })).toBeVisible();
    await page.getByRole('combobox', { name: 'Work Item type' }).selectOption('all');
    const card = page.getByRole('article', { name: story.title, exact: true });
    const target = page.getByTestId('kanban-column-ready');
    const sourceBox = await card.boundingBox();
    const targetBox = await target.boundingBox();
    if (!sourceBox || !targetBox) throw new Error('Work item drag geometry is unavailable');
    await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      sourceBox.x + sourceBox.width / 2 + 8,
      sourceBox.y + sourceBox.height / 2 + 8,
    );
    await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, {
      steps: 12,
    });
    await page.mouse.up();
  } else {
    await page.getByRole('button', { name: `Move ${story.title}` }).click();
    await page.getByRole('menuitem', { name: 'Ready', exact: true }).click();
  }
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`${root}/planning/overview`)).json()).epics
          .find((item: { id: string }) => item.id === epic.id)
          .features.find((item: { id: string }) => item.id === story.id).status,
    )
    .toBe('ready');
  await page.reload();
  if (info.project.name === 'chromium-mobile')
    await page.getByRole('button', { name: 'Previous column' }).click();
  await expect(page.getByRole('link', { name: story.title, exact: true })).toBeVisible();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('ux03-epic.png') });
});

test('UX-03 board shells keep the header inside the viewport and share column geometry @visual', async ({
  page,
}) => {
  const { path, epic } = await seed(page);
  await page.setViewportSize({ width: 1196, height: 900 });

  for (const boardPath of [`${path}/board`, `${path}/epics/${epic.id}`]) {
    await page.goto(boardPath);
    await expect(page.getByTestId('app-topbar')).toBeVisible();
    await noOverflow(page);

    const topbar = await page.getByTestId('app-topbar').boundingBox();
    expect(topbar).not.toBeNull();
    expect(topbar!.x + topbar!.width).toBeLessThanOrEqual(1196);

    const board = page.getByTestId('epic-work-item-board');
    await expect(board).toBeVisible();
    const widths = await board
      .getByTestId(/^kanban-column-/)
      .evaluateAll((columns) => columns.map((column) => column.getBoundingClientRect().width));
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(2);
    await expect(board).toHaveCSS('overflow-x', 'auto');
    expect(await board.evaluate((node) => node.scrollWidth)).toBeGreaterThanOrEqual(
      await board.evaluate((node) => node.clientWidth),
    );
  }
});

test('UX-04 Story panels, criteria, task status and notes persist @visual', async ({
  page,
}, info) => {
  const { path, root, story } = await seed(page);
  await page.goto(`${path}/features/${story.id}`);
  const description = page.getByRole('region', { name: 'Description', exact: true });
  const criteria = page.getByRole('region', { name: 'Acceptance criteria', exact: true });
  const tasks = page.getByRole('region', { name: 'Tasks', exact: true });
  await expect(description).toBeVisible();
  if (info.project.name === 'chromium-desktop') {
    await geometry(description, { x: 273, y: 243, width: 732, height: 142 });
    await geometry(criteria, { x: 273, y: 401, width: 732, height: 215 });
    await geometry(page.getByRole('region', { name: 'Notes', exact: true }), {
      x: 273,
      y: 632,
      width: 732,
      height: 168,
    });
    await geometry(page.getByRole('region', { name: 'Properties', exact: true }), {
      x: 1023,
      y: 243,
      width: 369,
      height: 219,
    });
    await geometry(tasks, { x: 1023, y: 478, width: 369, height: 211 });
  }
  await page.screenshot({ path: info.outputPath('ux04-story.png') });
  const satisfaction = page.waitForResponse(
    (response) =>
      response.url().includes('/acceptance-criteria/') && response.request().method() === 'PATCH',
  );
  await criteria
    .getByRole('checkbox', { name: 'Satisfy Dense-scene benchmark is documented' })
    .click();
  expect((await satisfaction).ok()).toBe(true);
  await expect(
    criteria.getByRole('checkbox', { name: 'Satisfy Dense-scene benchmark is documented' }),
  ).toBeChecked();
  await tasks
    .getByRole('combobox', { name: 'Status for Compare metrics with GT' })
    .selectOption('done');
  await expect(
    tasks.getByRole('combobox', { name: 'Status for Compare metrics with GT' }),
  ).toHaveValue('done');
  await page.getByRole('combobox', { name: 'Work item status', exact: true }).selectOption('ready');
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`${root}/planning/overview`)).json()).epics[0].features.find(
          (item: { id: string }) => item.id === story.id,
        ).status,
    )
    .toBe('ready');
  await page.getByRole('button', { name: 'Edit details', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Work item notes' })
    .fill('Synthetic persisted notes\nLine two');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('region', { name: 'Notes', exact: true })).toContainText(
    'Synthetic persisted notes',
  );
  await page.reload();
  await expect(page.getByRole('region', { name: 'Notes', exact: true })).toContainText(
    'Synthetic persisted notes',
  );
  await expect(
    tasks.getByRole('combobox', { name: 'Status for Compare metrics with GT' }),
  ).toHaveValue('done');
  await expect(
    criteria.getByRole('checkbox', { name: 'Satisfy Dense-scene benchmark is documented' }),
  ).toBeChecked();
  await noOverflow(page);
});

test('UX-05 Bug panels and real screenshot upload survive reload @visual', async ({
  page,
}, info) => {
  const { path, bug } = await seed(page);
  await page.goto(`${path}/features/${bug.id}`);
  const reproduce = page.getByRole('region', { name: 'How to reproduce', exact: true });
  await expect(reproduce).toBeVisible();
  if (info.project.name === 'chromium-desktop') {
    await geometry(reproduce, { x: 273, y: 243, width: 733, height: 256 });
    await geometry(page.getByRole('region', { name: 'Actual result', exact: true }), {
      x: 273,
      y: 512,
      width: 360,
      height: 194,
    });
    await geometry(page.getByRole('region', { name: 'Expected result', exact: true }), {
      x: 645,
      y: 512,
      width: 360,
      height: 194,
    });
    await geometry(page.getByRole('region', { name: 'Screenshots', exact: true }), {
      x: 1024,
      y: 243,
      width: 368,
      height: 286,
    });
    await geometry(page.getByRole('region', { name: 'Attach another screenshot', exact: true }), {
      x: 1024,
      y: 542,
      width: 368,
      height: 171,
    });
  }
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Add Bug screenshot' }).click();
  await (
    await chooser
  ).setFiles({
    name: 'synthetic.png',
    mimeType: 'image/png',
    buffer: await page.screenshot({ type: 'png' }),
  });
  const screenshot = page.getByRole('img', { name: 'Bug screenshot: synthetic.png' });
  await expect(screenshot).toBeVisible();
  await page.reload();
  await expect(screenshot).toBeVisible();
  expect(
    await screenshot.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
  ).toBe(true);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('ux05-bug.png') });
});

test('UX-10 mobile Epic composition matches the exact reference coordinates @visual', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-mobile', 'The reference node is 390 × 844.');
  const { path, root, epic } = await seed(page);
  const overview = await (await page.request.get(`${root}/planning/overview`)).json();
  const items = overview.epics.find((item: { id: string }) => item.id === epic.id).features;
  for (const [title, status] of [
    ['Dense-scene labeling', 'done'],
    ['Bounding box drift', 'ready'],
  ]) {
    const item = items.find((item: { title: string }) => item.title === title);
    expect(
      (await page.request.patch(`${root}/features/${item.id}`, { data: { status } })).ok(),
    ).toBe(true);
  }
  const readyBug = items.find((item: { title: string }) => item.title === 'Bounding box drift');
  const upload = await page.request.post(`${root}/features/${readyBug.id}/attachments`, {
    data: {
      file_name: 'synthetic-reference.png',
      content_type: 'image/png',
      data_base64:
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p3sAAAAASUVORK5CYII=',
    },
  });
  expect(upload.status(), await upload.text()).toBe(201);
  await page.goto(`${path}/epics/${epic.id}`);
  const heading = page.getByRole('heading', { name: 'Board', exact: true });
  await expect(heading).toBeVisible();
  const selector = page.getByRole('group', { name: 'Board columns' });
  await geometry(heading, { x: 24, y: 79, height: 34 });
  await geometry(selector, { x: 24, y: 146, width: 342, height: 36 });
  await selector.getByRole('button', { name: 'Previous column' }).click();
  await expect(selector).toContainText('Ready · 2/5');
  const column = page.getByTestId('kanban-column-ready');
  await expect(column.getByRole('heading')).toContainText('2');
  await geometry(column, { x: 24, y: 194, width: 342 });
  const story = column.getByRole('article', { name: 'GPU batch inference', exact: true });
  const bug = column.getByRole('article', { name: 'Bounding box drift', exact: true });
  await geometry(story, { x: 24, y: 228, width: 342, height: 88 });
  await geometry(bug, { x: 24, y: 325, width: 342, height: 88 });
  await geometry(page.getByRole('button', { name: 'New Work Item', exact: true }), {
    x: 24,
    width: 342,
    height: 36,
  });
  await story.getByRole('link').click();
  await expect(
    page.getByRole('region', { name: 'Acceptance criteria' }).getByRole('checkbox'),
  ).toHaveCount(3);
  await page.goBack();
  await page.getByRole('button', { name: 'Previous column' }).click();
  await bug.getByRole('link').click();
  await expect(
    page.getByRole('img', { name: 'Bug screenshot: synthetic-reference.png' }),
  ).toBeVisible();
  await page.goBack();
  await page.getByRole('button', { name: 'Previous column' }).click();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('ux10-mobile-epic.png') });
});
