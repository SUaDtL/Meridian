import { expect, test, type Locator } from '@playwright/test';
import { openExample, ready, renderedSourceLines } from './helpers';

async function inView(control: Locator) {
  await expect(control).toBeInViewport({ ratio: 1 });
  expect(await control.evaluate(element => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  })).toBe(true);
}

test('the first screen offers direct routes to each kind of project', async ({ page }) => {
  for (const [width, height] of [[1366, 768], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (const name of ['Start from scratch', 'Build with guidance', 'Systems and relationships',
      'Chart values', 'Engineering file', 'Browse components', 'Browse examples', 'Import a project or Mermaid file']) {
      await inView(page.getByRole('button', { name, exact: true }));
    }
    await page.getByRole('button', { name: 'Chart values', exact: true }).click();
    const chart = page.getByRole('dialog', { name: 'Chart values' });
    await expect(chart.getByLabel('Chart data file')).toBeVisible();
    await chart.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('meridian:v2'))).toBeNull();
  }
});

test('the last project is one searchable entry, with no second copy or detached backup action', async ({ page }) => {
  await page.goto('/');
  await openExample(page);
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  const resume = page.getByRole('button', { name: 'Continue project: Edge to cloud' });
  await inView(resume);
  await expect(page.getByText('Edge to cloud', { exact: true })).toHaveCount(1);
  await page.getByRole('button', { name: 'Manage projects' }).click();
  const manager = page.getByRole('dialog');
  await manager.getByLabel('Search projects').fill('unrelated');
  await expect(manager.getByRole('button', { name: 'Download current backup' })).toHaveCount(0);
  await manager.getByLabel('Search projects').clear();
  await expect(manager.getByRole('button', { name: 'Download current backup' })).toBeEnabled();
});

test('an example opens straight into editing without a notice covering the drawing or next dialog', async ({ page }) => {
  await page.goto('/');
  await openExample(page);
  await expect(page.locator('.toast')).toHaveCount(0, { timeout: 600 });
  await expect(page.getByText(/Drag to pan/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Edit heading', exact: true }).click();
  await expect(page.getByRole('dialog').locator('.toast')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Edit heading', exact: true })).toBeFocused();
});

for (const [width, height] of [[1366, 768], [390, 844], [320, 568]]) {
  test(`the export action stays reachable at ${width} × ${height} while switching formats`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // Exercise the first action before Home has necessarily mounted.
    await page.goto('/', { waitUntil: 'commit' });
    await openExample(page);
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('img', { name: 'Preview of the export frame' })).toBeVisible();
    await inView(dialog.getByRole('button', { name: 'Download PNG', exact: true }));
    for (const format of ['Project', 'SVG', 'HTML', 'PNG']) {
      await dialog.getByRole('button', { name: new RegExp('^' + format + '\\b') }).click();
      await inView(dialog.getByRole('button', { name: /^Download / }));
    }
    await dialog.getByRole('button', { name: /^Project\b/ }).click();
    await expect(dialog.getByText(/private presenter notes/i)).toBeVisible();
    await page.keyboard.press('Escape');
    await ready(page);
  });
}

test('outline prioritizes elements and reveals actions for the actual selection', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Build with guidance' }).click();
  const guide = page.getByRole('dialog', { name: 'Build with guidance' });
  await guide.getByLabel('Put one step on each line').fill('Intake\nDesign\nDeliver');
  await guide.getByRole('button', { name: 'Review connections' }).click();
  await guide.getByRole('button', { name: 'Preview process' }).click();
  await guide.getByRole('button', { name: 'Create process' }).click();
  await ready(page);
  await page.getByRole('button', { name: 'Authoring tools' }).click();
  await page.getByRole('button', { name: 'Outline', exact: true }).click();
  const outline = page.getByRole('dialog', { name: 'Diagram outline' });
  const frame = outline.getByRole('button', { name: 'Frame selected elements' });
  await expect(outline.getByRole('treeitem')).toHaveCount(3);
  await expect(frame).toHaveCount(0);
  await outline.getByRole('treeitem').first().click();
  await expect(frame).toBeEnabled();
  await outline.getByLabel('Find an element').fill('Design');
  await expect(outline.getByRole('status')).toContainText('1 selected · 1 hidden');
  await outline.getByRole('button', { name: 'Clear selection' }).click();
  await expect(frame).toHaveCount(0);
});

test('keyboard dismissal restores the Home control through a nested builder and a lazy dialog', async ({ page }) => {
  await page.goto('/');
  for (const label of ['Build with guidance', 'Chart values', 'Manage projects', 'Quick guide']) {
    const trigger = page.getByRole('button', { name: label, exact: true });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    if (label === 'Build with guidance') {
      await page.getByRole('dialog').getByRole('button', { name: 'Chart values' }).click();
      await expect(page.getByRole('dialog', { name: 'Chart values' })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  }
});

test('the process preview and create button are in reach before the connection transcript', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Build with guidance' }).click();
  const dialog = page.getByRole('dialog');
  const steps = Array.from({ length: 12 }, (_, i) => 'Review request ' + (i + 1));
  await dialog.getByLabel('Put one step on each line').fill(steps.join('\n'));
  await dialog.getByRole('button', { name: 'Review connections' }).click();
  await dialog.getByRole('button', { name: 'Preview process' }).click();
  const create = dialog.getByRole('button', { name: 'Create process' });
  await expect(create).toBeEnabled();
  await inView(create);
  await expect(dialog.getByRole('img', { name: 'Proposed process diagram' })).toBeInViewport({ ratio: 1 });
  await dialog.getByText('Steps and connections', { exact: true }).click();
  await expect(dialog.getByRole('list', { name: 'Process steps' }).getByRole('listitem')).toHaveCount(12);
  await inView(create);
});

test('chart review shows the drawing, retained-data notice and decision before file measurements', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Chart values' }).click();
  const chart = page.getByRole('dialog');
  await chart.getByLabel('Paste chart data').fill('City,Visits\nBergen,20\nOslo,42');
  await inView(chart.getByRole('button', { name: 'Read data' }));
  await chart.getByRole('button', { name: 'Read data' }).click();
  await chart.getByRole('group', { name: 'Visits', exact: true }).getByLabel('Type').selectOption('number');
  await inView(chart.getByRole('button', { name: 'Confirm columns' }));
  await chart.getByRole('button', { name: 'Confirm columns' }).click();
  await chart.getByLabel('Title', { exact: true }).fill('Visitors');
  await inView(chart.getByRole('button', { name: 'Review chart' }));
  await chart.getByRole('button', { name: 'Review chart' }).click();
  await inView(chart.getByRole('button', { name: 'Create chart project' }));
  await expect(chart.getByRole('img', { name: 'Visitors' })).toBeInViewport({ ratio: 1 });
  const figure = chart.getByRole('img', { name: 'Visitors' });
  await expect(figure).toHaveAccessibleDescription(/2 observations\./, { timeout: 1500 });
  await expect(figure).not.toHaveAccessibleDescription(/retained rows/);
  await expect(chart.getByRole('button', { name: /^(Next|Previous) rows$/ })).toHaveCount(0);
  const storage = chart.getByRole('region', { name: 'Chart storage' });
  await expect(storage.getByText(/saves all rows in the selected columns, even those hidden by filters/)).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(storage.getByText(/saves all rows in the selected columns, even those hidden by filters/)).toBeInViewport({ ratio: 1 });
  await expect(chart.getByRole('img', { name: 'Visitors' })).toBeInViewport({ ratio: 1 });
  await expect(storage.getByText(/^Chart data /)).toBeHidden();
  await storage.getByText('Storage details').click();
  await expect(storage.getByText(/^Chart data /)).toBeVisible();
  await expect(storage.getByText(/^Complete project /)).toBeVisible();
  const table = chart.getByRole('table', { name: 'Displayed values' });
  await expect(table.getByRole('rowheader', { name: 'Oslo' })).toBeVisible();
  const search = chart.getByRole('searchbox', { name: 'Find a value in displayed values' });
  await search.fill('Oslo');
  await expect(table.getByRole('rowheader', { name: 'Bergen' })).toHaveCount(0);
  await search.clear();
  await expect(table.getByRole('rowheader', { name: 'Bergen' })).toBeVisible();
});

test('pasted chart data replaces the selected file in the form and in the import', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Chart values' }).click();
  const chart = page.getByRole('dialog');
  const file = chart.getByLabel('Chart data file');
  await file.setInputFiles({ name: 'original.csv', mimeType: 'text/csv', buffer: Buffer.from('Item,Old\nA,1') });
  await chart.getByLabel('Paste chart data').fill('City,Visits\nBergen,20\nOslo,42');
  await expect(file).toHaveValue('');
  await chart.getByRole('button', { name: 'Read data' }).click();
  await expect(chart.getByRole('group', { name: 'Visits', exact: true })).toBeVisible();
  await expect(chart.getByRole('group', { name: 'Old', exact: true })).toHaveCount(0);
});

test('the mobile authoring shortcut opens the tools, with the canvas still one tap away', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Build with guidance' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Project title').fill('Mobile process');
  await dialog.getByLabel('Put one step on each line').fill('Open\nResolve');
  for (const name of ['Review connections', 'Preview process', 'Create process']) {
    await dialog.getByRole('button', { name, exact: true }).click();
  }
  await ready(page);
  await page.getByRole('button', { name: 'Authoring tools' }).click();
  await inView(dialog.getByRole('button', { name: 'Outline', exact: true }));
  await dialog.getByRole('button', { name: 'Canvas', exact: true }).click();
  await expect(dialog.getByRole('img', { name: 'Diagram preview for Mobile process' })).toBeVisible();
});

test('the single scene editor distinguishes private notes from the public description', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await openExample(page);
  await page.getByRole('button', { name: 'Storyboard', exact: true }).click();
  const story = page.getByRole('region', { name: 'Presentation storyboard' });
  await story.getByRole('button', { name: 'Create first scene' }).click();
  await inView(story.getByLabel('Public scene description'));
  await expect(story.getByLabel('Presenter notes')).toHaveAccessibleDescription(/Private.*project backups/);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Story', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Inspector mode' })).toHaveCount(0);
  await inView(story.getByLabel('Presenter notes'));
});

test('narrow desktop inspectors fit theme names, frame options and timing steppers', async ({ page }) => {
  await page.setViewportSize({ width: 801, height: 660 });
  await page.goto('/');
  await openExample(page);
  const inspector = page.locator('.mi-inspector-scroll');
  await expect(inspector.getByRole('button', { name: 'Porcelain' })).toBeVisible();
  expect(await inspector.locator('.mi-theme-name').evaluateAll(items =>
    items.every(item => item.scrollWidth <= item.clientWidth + 1))).toBe(true);
  await inspector.getByText('Canvas & frame', { exact: true }).click();
  expect(await inspector.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: 'Storyboard', exact: true }).click();
  await page.getByRole('button', { name: 'Create first scene' }).click();
  await expect(page.getByRole('button', { name: 'Increase transition' })).toBeVisible();
  expect(await page.locator('.sb-scroll').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('PNG size stays with the download while readability refers to viewing width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await page.goto('/');
  await openExample(page);
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const size = dialog.getByText(/^[\d,]+ × [\d,]+ px$/);
  await expect(size).toBeInViewport({ ratio: 1, timeout: 1500 });
  const full = await size.innerText();
  await dialog.getByLabel('Resolution').selectOption('1');
  await expect(size).not.toHaveText(full);
  await dialog.getByLabel('Output target').selectOption('figure');
  await dialog.getByText('Frame details').click();
  await expect(dialog.getByText(/640 px wide/).first()).toBeVisible();
  await dialog.getByRole('button', { name: /^Project\b/ }).click();
  await expect(size).toHaveCount(0);
});

test('engineering formats switch directly before file selection and return to Home', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Engineering file' }).click();
  const dialog = page.getByRole('dialog');
  const formats = dialog.getByRole('navigation', { name: 'Engineering file type' });
  for (const [format, input] of [['Terraform JSON', 'Terraform JSON file'], ['JSON Schema', 'JSON Schema files'], ['OpenAPI', 'OpenAPI specification']]) {
    const choose = formats.getByRole('button', { name: 'Import ' + format, exact: true });
    await inView(choose);
    await choose.press('Enter');
    await expect(formats.locator('[aria-current="page"]')).toHaveText(format);
    await expect(dialog.getByLabel(input)).toBeInViewport();
  }
  await dialog.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Engineering file' })).toBeFocused();
});

test('components use the same Back action as other direct routes and lead with usable choices', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/');
  const browse = page.getByRole('button', { name: 'Browse components' });
  await browse.click();
  const dialog = page.getByRole('dialog');
  const search = dialog.getByLabel('Search components');
  const first = dialog.getByRole('button', { name: /API, queue, and worker/ });
  await inView(first);
  expect((await first.boundingBox())!.x).toBeLessThanOrEqual((await search.boundingBox())!.x + 2);
  await search.fill('approval');
  await expect(first).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: /Approval branch/ })).toBeVisible();
  await dialog.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(browse).toBeFocused();
});

test('an import receipt stays out of later dialogs and recent search reaches older matches', async ({ page }) => {
  await page.goto('/');
  for (const name of ['Oslo', 'Lima', 'Turin', 'Leeds', 'Riga', 'Kyoto', 'Perth']) {
    await page.locator('input[aria-label="Import project file"]').setInputFiles({
      name: name + ' office.mmd', mimeType: 'text/plain', buffer: Buffer.from('flowchart LR\n A --> B'),
    });
    await ready(page);
    await expect(page.locator('.toast')).toContainText('Imported as a separate project.');
    await expect(page.getByRole('button', { name: 'Edit heading', exact: true })).toContainText(name + ' office');
    if (name === 'Oslo') {
      await page.getByRole('button', { name: 'Edit heading', exact: true }).click();
      await expect(page.getByRole('dialog').locator('.toast')).toHaveCount(0, { timeout: 800 });
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: 'Home', exact: true }).click();
  }
  const search = page.getByRole('searchbox', { name: 'Search recent projects' });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Recent projects');
  await page.getByRole('button', { name: 'Manage projects' }).press('Tab');
  await expect(search).toBeFocused();
  await search.fill('No matches');
  await expect(page.getByText('No matching projects.')).toBeVisible();
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('New project');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('No matches');
  await search.fill('office');
  const older = page.getByRole('button', { name: /Oslo office/ });
  await expect(older).toBeVisible();
  await search.clear();
  await expect(older).toHaveCount(0);
  await search.fill('oslo');
  await older.click();
  await ready(page);
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Continue project: Oslo office (imported)', exact: true })).toBeVisible();
  await expect(page.getByText('Oslo office (imported)', { exact: true })).toHaveCount(1);
});

test('a guided source draft reveals only the applicable actions and scrolls the preview into reach', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await click('Build with guidance');
  await page.getByLabel('Project title').fill('Morning dispatch');
  await page.locator('[name=process-steps]').fill('Receive\nSort\nDeliver');
  await click('Review connections');
  await click('Preview process');
  await click('Create process');
  await click('Authoring tools');
  await click('Edit Mermaid source');
  const dialog = page.getByRole('dialog', { name: 'Edit Mermaid source' });
  const editor = dialog.getByRole('textbox', { name: 'Mermaid source' });
  await expect(editor).toBeFocused();
  const apply = dialog.getByRole('button', { name: 'Apply source' });
  await expect(apply).toHaveCount(0, { timeout: 800 });
  await expect(dialog.getByRole('button', { name: 'Discard draft' })).toHaveCount(0);
  await expect(dialog.getByRole('group', { name: 'Project history' })).toHaveCount(0);
  const lines = await renderedSourceLines(editor);
  await editor.fill(lines.join('\n').replace('Sort', 'Sort by address'));
  const preview = dialog.getByRole('button', { name: 'Preview source' });
  await inView(preview);
  await preview.click();
  await expect(dialog.getByRole('img', { name: 'Proposed diagram from source' })).toBeInViewport({ ratio: .95 });
  await expect(apply).toBeEnabled();
  await inView(apply);
  await editor.fill(lines.join('\n').replace('Sort', 'Sort by postcode'));
  await expect(apply).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Discard draft' }).click();
  await expect.poll(() => renderedSourceLines(editor)).toEqual(lines);
  await expect(preview).toBeDisabled();
});

test('a long imported name fits Home, and Undo stays usable while focused', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const name = 'W'.repeat(117) + ' Δ';
  await page.locator('input[aria-label="Import project file"]').setInputFiles({
    name: name + '.mmd', mimeType: 'text/plain', buffer: Buffer.from('flowchart LR\n A --> B'),
  });
  await ready(page);
  const notice = page.locator('.toast');
  await expect(notice).toBeVisible();
  expect(await notice.evaluate(item => item.scrollWidth <= item.clientWidth)).toBe(true);
  await inView(page.getByRole('button', { name: 'Dismiss notification' }));
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(notice).toHaveCount(0, { timeout: 800 });
  const home = page.locator('.home-screen');
  expect(await home.evaluate(item => item.scrollWidth <= item.clientWidth)).toBe(true);
  await inView(page.getByRole('button', { name: 'Continue project: ' + name + ' (imported)', exact: true }));
  await page.getByRole('button', { name: 'Manage projects' }).click();
  const remove = page.getByRole('button', { name: /^Delete W/ });
  await remove.click();
  const cancel = page.getByRole('button', { name: 'Cancel', exact: true });
  const row = page.locator('.project-row').filter({ has: remove });
  expect(await row.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await expect(cancel).toBeFocused({ timeout: 2000 });
  await inView(cancel);
  await cancel.press('Enter');
  await expect(remove).toBeFocused();
  await remove.press('Enter');
  await expect(cancel).toBeFocused();
  await page.clock.install();
  await page.getByRole('button', { name: 'Remove project' }).click();
  const undo = notice.getByRole('button', { name: 'Undo', exact: true });
  await undo.focus();
  await inView(undo);
  await page.mouse.move(2, 2);
  await page.clock.fastForward(13000);
  await expect(undo).toBeFocused();
  await undo.press('Enter');
  await ready(page);
  await expect(page.getByRole('button', { name: 'Edit heading', exact: true })).toContainText(name);
});

test('chart review reserves space for the scrollbar as the window changes shape', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Chart values' }).click();
  const chart = page.getByRole('dialog');
  await chart.getByLabel('Paste chart data').fill('Team,Requests\nNorth,34\nSouth,184\nEast,7');
  await chart.getByRole('button', { name: 'Read data' }).click();
  await chart.getByRole('group', { name: 'Requests', exact: true }).getByLabel('Type').selectOption('number');
  await chart.getByRole('button', { name: 'Confirm columns' }).click();
  await chart.getByLabel('Title', { exact: true }).fill('Requests by team');
  await chart.getByRole('button', { name: 'Review chart' }).click();
  await expect(chart.getByRole('img', { name: 'Requests by team' })).toBeVisible();
  const create = chart.getByRole('button', { name: 'Create chart project' });
  const body = chart.locator('.modal-body');
  for (const [width, height] of [[768, 464], [412, 915], [1587, 456], [495, 1043], [924, 711], [363, 945]]) {
    await page.setViewportSize({ width, height });
    await inView(create);
    const overflow = await body.evaluate(el => el.scrollWidth - el.clientWidth);
    // The data table has its own horizontal scroll area. The dialog should not.
    expect(overflow, 'chart review at ' + width + ' × ' + height).toBeLessThanOrEqual(1);
  }
});

for (const [mode, action, choice] of [
  ['layout', 'Compare layouts', 'Compact'], ['design', 'Explore designs', 'Technical'],
]) {
  test(mode + ' review brings the drawing into view and keeps the decision available', async ({ page }) => {
    await page.goto('/');
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
    await click('Build with guidance');
    await page.getByLabel('Project title').fill('Intake process');
    await page.locator('[name=process-steps]').fill('Open\nReview\nResolve');
    await click('Review connections');
    await click('Preview process');
    await click('Create process');
    await ready(page);
    await click('Authoring tools');
    await click(action);
    const dialog = page.getByRole('dialog', { name: action });
    const choices = dialog.getByRole('group', { name: mode === 'layout' ? 'Layout alternatives' : 'Design recipes' });
    await choices.getByRole('button', { name: new RegExp('^' + choice) }).click();
    await page.setViewportSize({ width: 360, height: 640 });
    const preview = dialog.getByRole('button', { name: 'Preview ' + choice });
    const apply = dialog.getByRole('button', { name: 'Apply ' + choice });
    await inView(preview);
    await expect(apply).toBeDisabled();
    await expect(dialog.getByRole('group', { name: 'Comparison view' })).toHaveCount(0);
    if (mode === 'layout') {
      await expect(choices).not.toContainText(/Dagre|ELK/);
      await dialog.getByText('Layout settings', { exact: true }).click();
      await expect(dialog.getByText(/Layout engine.*Dagre/)).toBeVisible();
    }
    await preview.click();
    await expect(apply).toBeEnabled();
    const views = dialog.getByRole('group', { name: 'Comparison view' });
    await expect(views).toBeFocused();
    await expect(dialog.getByRole('img', { name: 'Proposed ' + choice + ' ' + mode })).toBeInViewport({ ratio: .95 });
    await inView(apply);
    await views.getByRole('button', { name: 'Side by side' }).click();
    await expect(dialog.getByRole('img', { name: 'Current diagram design' })).toBeVisible();
    const body = dialog.locator('.modal-body');
    for (const [width, height] of [[800, 650], [768, 1024], [390, 844], [320, 568], [495, 1043], [924, 711], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await inView(apply);
      const extra = await body.evaluate(el => el.scrollWidth - el.clientWidth);
      expect(extra, mode + ' comparison at ' + width + ' × ' + height).toBeLessThanOrEqual(1);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });
}
