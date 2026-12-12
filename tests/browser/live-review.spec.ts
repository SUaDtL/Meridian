import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { expect, test, type Locator, type Page } from '@playwright/test';
import JSZip from 'jszip';
import { createDocument } from '../../src/lib/storage';
import { createScene } from '../../src/lib/storyboard';
import type { StudioDocument } from '../../src/types';

const recovery = 'flowchart LR\n  A["Intake café request"]\n  B{"Approved?"}\n  C["Deliver result"]\n  D["Repair & retry"]\n  A --> B\n  B -->|Yes| C\n  B -->|No| D\n  D --> A';
const grouped = 'flowchart LR\n  subgraph DEV["Delivery team"]\n    A["Plan café release"] --> B["Build & test"]\n    B --> C{"Checks pass?"}\n  end\n  C -->|Yes| D["Stage release"]\n  C -->|No| E["Repair"]\n  E --> B\n  D --> F["Review"]\n  F --> G["Ship"]';
const relationshipRows = 'Source,Target,Label\nWeb café,API,submit\nAPI,"Store, primary",write\n"Store, primary",API,read\nAPI,Web café,respond';
const relationshipsTitle = 'REVIEW 2026-11-25 Relationships';
const recoveryTitle = 'REVIEW 2026-11-25 Recovery';
const recoverySubtitle = 'Intake reaches approval. Yes leads to delivery; No leads to repair and returns to intake.';
const privateNote = 'PRIVATE REVIEW NOTE 2026-11-25. Explain the approval before delivery.';

async function download(page: Page, activate: () => Promise<void>) {
  const [file] = await Promise.all([page.waitForEvent('download'), activate()]);
  expect(await file.failure()).toBeNull();
  return file;
}

function exportDialog(page: Page) {
  return page.getByRole('dialog', { name: 'Export diagram' });
}

async function openRecovery(page: Page) {
  const project: StudioDocument = {
    ...createDocument(), title: recoveryTitle, source: recovery, subtitle: recoverySubtitle,
    design: { preset: 'custom', elements: { 'node:C': { shape: 'stadium' } } },
    storyboard: { version: 1, loop: false, scenes: [
      { ...createScene(), title: 'Overview', notes: privateNote },
      { ...createScene(), title: 'Delivery focus', duration: 10, notes: privateNote,
        camera: { mode: 'elements', keys: ['node:C'], padding: 56 } },
    ] },
  };
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({
    name: 'recovery.meridian.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(page.getByTestId('rendered-diagram')).toBeVisible();
}

async function openRelationships(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Build with guidance' }).click();
  await page.getByRole('button', { name: 'Systems and relationships' }).click();
  const dialog = page.getByRole('dialog', { name: 'Systems and relationships' });
  await dialog.getByLabel('Project title').fill(relationshipsTitle);
  await dialog.getByLabel('Paste a relationship table').fill(relationshipRows);
  await dialog.getByRole('button', { name: 'Read table' }).click();
  await dialog.getByRole('button', { name: 'Preview relationships' }).click();
  await expect(dialog.getByText(/3 systems · 4 relationships/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Create systems diagram' }).click();
  await expect(page.getByTestId('rendered-diagram')).toBeVisible();
}

async function searchCommands(page: Page, query: string) {
  await page.getByRole('button', { name: 'Commands', exact: true }).click();
  const palette = page.getByRole('dialog', { name: 'Commands' });
  await palette.getByRole('combobox', { name: 'Search commands' }).fill(query);
  return palette;
}

test('F07: all two-scene header controls fit and export completes by keyboard and pointer', async ({ page }) => {
  await openRecovery(page);
  const header = page.locator('.app-bar');
  const present = header.getByRole('button', { name: 'Present', exact: true });
  const exportButton = header.getByRole('button', { name: 'Export', exact: true });
  for (const [width, height] of [[320, 680], [390, 844], [480, 844], [561, 900], [768, 1024], [1366, 900], [1600, 1000]]) {
    await page.setViewportSize({ width, height });
    await expect(header.getByLabel('Presentation advance')).toBeVisible();
    for (const control of await header.locator('button:visible, select:visible').all()) {
      const box = (await control.boundingBox())!;
      expect(box.x, `left focus clearance at ${width}px`).toBeGreaterThanOrEqual(5);
      expect(box.x + box.width, `right focus clearance at ${width}px`).toBeLessThanOrEqual(width - 5);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await present.focus();
  await page.keyboard.press('Tab');
  await expect(exportButton).toBeFocused();
  expect(await exportButton.evaluate(node => node.matches(':focus-visible'))).toBe(true);
  await page.keyboard.press('Enter');
  const dialog = exportDialog(page);
  const png = dialog.getByRole('button', { name: 'Download PNG', exact: true });
  for (let i = 0; i < 24 && !(await png.evaluate(node => node === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(png).toBeFocused();
  await expect(png).toBeInViewport({ ratio: 1 });
  const image = await download(page, () => page.keyboard.press('Enter'));
  const bytes = await readFile((await image.path())!);
  expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await exportButton.click();
  await dialog.getByRole('button', { name: /^SVG Scalable/ }).click();
  const svg = await download(page, () => dialog.getByRole('button', { name: 'Download SVG' }).click());
  expect(await readFile((await svg.path())!, 'utf8')).toContain(recoverySubtitle);
});

test('F03: the project remembers its mode and Manual starts at the first scene', async ({ page, context }) => {
  await openRecovery(page);
  const mode = page.getByLabel('Presentation advance');
  await expect(mode).toHaveValue('auto');
  await mode.selectOption('manual');
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  const reopened = await context.newPage();
  await reopened.goto('/');
  await reopened.getByRole('button', { name: new RegExp('Continue project: ' + recoveryTitle) }).click();
  await expect(reopened.getByLabel('Presentation advance')).toHaveValue('manual');
  const present = reopened.getByRole('button', { name: 'Present', exact: true });
  await present.click();
  const timeline = reopened.getByLabel('Presentation timeline');
  const play = reopened.getByRole('button', { name: 'Play presentation' });
  const pause = reopened.getByRole('button', { name: 'Pause presentation' });
  await expect(play).toBeVisible();
  await expect(timeline).toHaveValue('0');
  await reopened.keyboard.press('ArrowRight');
  await expect(timeline).toHaveValue('5');
  await expect(play).toBeVisible();
  await reopened.keyboard.press('ArrowLeft');
  await expect(timeline).toHaveValue('0');
  await reopened.keyboard.press('Escape');
  await reopened.getByLabel('Presentation advance').selectOption('auto');
  await expect(reopened.getByText('Saved locally', { exact: true })).toBeVisible();
  await reopened.reload();
  await reopened.getByRole('button', { name: new RegExp('Continue project: ' + recoveryTitle) }).click();
  await expect(reopened.getByLabel('Presentation advance')).toHaveValue('auto');
  await present.click();
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(play).toBeVisible();
  await timeline.focus();
  await timeline.press('End');
  await expect(timeline).toHaveValue('15');
  await play.click();
  await expect(pause).toBeVisible();
  await expect(play).toBeVisible({ timeout: 22_000 });
  await expect(timeline).toHaveValue('15');
  await expect(reopened.getByRole('button', { name: 'Next presentation scene' })).toBeDisabled();
});

test('F02: unsupported grouped Rename leaves the same source editor open', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start from scratch' }).click();
  const code = page.locator('.cm-content');
  await code.click();
  await page.keyboard.insertText(grouped);
  await expect(page.getByTestId('rendered-diagram').locator('[data-element-kind="node"]')).toHaveCount(7);
  for (let attempt = 0; attempt < 2; attempt++) {
    const palette = await searchCommands(page, 'Rename node');
    const rename = palette.getByRole('option', { name: /Rename node/ });
    await expect(rename).toHaveAttribute('aria-disabled', 'true');
    await expect(rename).toContainText('Use standalone node declarations in Mermaid source');
    await palette.getByRole('combobox').press('Enter');
    await expect(palette).toBeVisible();
    await palette.getByRole('combobox').press('Escape');
    await expect(code).toBeVisible();
    expect(await code.innerText()).toBe(grouped);
    await expect(page.getByRole('button', { name: 'Authoring tools' })).toHaveCount(0);
  }
});

test('F02 and F06: supported Rename is reversible and export commands identify distinct purposes', async ({ page }) => {
  await openRelationships(page);
  const source = page.locator('.accepted-source pre');
  const original = await source.textContent();
  const palette = await searchCommands(page, 'Rename node');
  await palette.getByRole('combobox').press('Enter');
  const editor = page.getByRole('dialog', { name: 'Edit flowchart' });
  const node = editor.getByLabel('Node to rename');
  await node.press('Home');
  for (let i = 0; i < 4 && !(await node.locator('option:checked').innerText()).startsWith('API ('); i++) await node.press('ArrowDown');
  await expect(node.locator('option:checked')).toHaveText(/^API \(/);
  await editor.getByLabel('Node label', { exact: true }).fill('API keyboard review');
  await editor.getByRole('button', { name: 'Preview change' }).press('Enter');
  await expect(editor.getByRole('img', { name: 'Proposed diagram' })).toBeVisible();
  await editor.getByRole('button', { name: 'Apply change' }).press('Enter');
  await expect(source).toContainText('API keyboard review');
  await page.keyboard.press('Control+z');
  await expect.poll(() => source.textContent()).toBe(original);

  await searchCommands(page, 'export');
  await expect(palette.getByRole('option', { name: /Download HTML presentation/ })).toHaveCount(1);
  const exportAction = palette.getByRole('option', { name: /Export diagram/ });
  await expect(exportAction).toHaveCount(1);
  await exportAction.click();
  await expect(exportDialog(page)).toBeVisible();
});

test('F01: Projects backs up the guided project and imports it into a separate workspace', async ({ page, browser }) => {
  await openRelationships(page);
  const inspect = page.getByLabel('Inspect an element');
  await expect(inspect.locator('option').filter({ hasText: /^API$/ })).toHaveCount(1);
  const api = (await inspect.locator('option').filter({ hasText: /^API$/ }).getAttribute('value'))!;
  await inspect.selectOption(api);
  await page.getByLabel('Node shape', { exact: true }).selectOption('stadium');
  await page.getByRole('button', { name: 'Storyboard', exact: true }).click();
  const story = page.getByRole('region', { name: 'Presentation storyboard' });
  await story.getByRole('button', { name: 'Create first scene' }).click();
  await story.getByLabel('Scene title').fill('Relationship overview');
  await story.getByLabel('Presenter notes').fill(privateNote);
  await story.getByLabel('Public scene description').fill('Web submits to API, which reads and writes the primary store.');
  await page.getByLabel('Presentation advance').selectOption('manual');
  await page.getByRole('button', { name: 'Open projects' }).click();
  const projects = page.getByRole('dialog', { name: 'Your projects' });
  await expect(projects.getByRole('button', { name: 'Import', exact: true }))
    .toHaveAccessibleDescription('Import a backup to open it as a separate project');
  await expect(projects.getByText('Backups include private presenter notes.')).toBeVisible();
  const file = await download(page, () => projects.getByRole('button', { name: 'Download current backup' }).click());
  const bytes = await readFile((await file.path())!);
  const saved = JSON.parse(bytes.toString('utf8'));
  expect(saved.schema).toBe('meridian/v3');
  expect(saved.source).toContain('Web café');
  expect(saved.source).toContain('Store, primary');
  expect(saved.identity.elements.filter((element: { elementKind: string }) => element.elementKind === 'edge')).toHaveLength(4);
  expect(Object.values(saved.design.elements)).toContainEqual({ shape: 'stadium' });
  expect(saved.storyboard).toMatchObject({ advance: 'manual', scenes: [{ title: 'Relationship overview', notes: privateNote }] });

  await projects.getByRole('button', { name: 'Duplicate current' }).click();
  await expect(page.getByRole('button', { name: 'Edit diagram title' })).toHaveText(relationshipsTitle + ' copy');
  await page.getByRole('button', { name: 'Open projects' }).click();
  await expect(projects.getByText(relationshipsTitle, { exact: true })).toBeVisible();

  const destination = await browser.newContext();
  const unrelated = { ...createDocument(), title: 'Unrelated workspace project', source: 'flowchart LR\n A[Keep this]' };
  try {
    const imported = await destination.newPage();
    await imported.goto('/');
    await imported.getByLabel('Import project file').setInputFiles({
      name: 'unrelated.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(unrelated)),
    });
    await expect(imported.getByTestId('rendered-diagram')).toBeVisible();
    await imported.getByLabel('Import project file').setInputFiles({
      name: file.suggestedFilename(), mimeType: 'application/json', buffer: bytes,
    });
    await expect(imported.getByTestId('rendered-diagram')).toBeVisible();
    await expect(imported.getByLabel('Presentation advance')).toHaveValue('manual');
    await imported.getByRole('button', { name: 'Storyboard', exact: true }).click();
    const importedStory = imported.getByRole('region', { name: 'Presentation storyboard' });
    await expect(importedStory.getByLabel('Presenter notes')).toHaveValue(privateNote);
    await expect(importedStory.getByLabel('Public scene description')).toHaveValue('Web submits to API, which reads and writes the primary store.');
    await imported.getByRole('button', { name: 'Open projects' }).click();
    const inventory = imported.getByRole('dialog', { name: 'Your projects' });
    await expect(inventory.getByText(relationshipsTitle + ' (imported)', { exact: true })).toBeVisible();
    await expect(inventory.getByText(unrelated.title + ' (imported)', { exact: true })).toBeVisible();
    const copy = await download(imported, () => inventory.getByRole('button', { name: 'Download current backup' }).click());
    const restored = JSON.parse(await readFile((await copy.path())!, 'utf8'));
    expect(restored.id).not.toBe(saved.id);
    expect(restored).toEqual({ ...saved, id: restored.id, revision: 0 });
  } finally { await destination.close(); }
});

for (const input of ['pointer', 'keyboard'] as const) {
  test(`F04: decision-and-loop validation leads to the right fields by ${input}`, async ({ page }) => {
    const act = (control: Locator) => input === 'pointer' ? control.click() : control.press('Enter');
    await page.goto('/');
    await act(page.getByRole('button', { name: 'Build with guidance' }));
    const wizard = page.getByRole('dialog', { name: 'Build with guidance' });
    await wizard.getByLabel('Project title').fill('Decision and loop');
    await wizard.getByLabel('Put one step on each line').fill('Intake café request\nReview constraints\nApprove work\nDeliver result');
    await act(wizard.getByRole('button', { name: 'Review connections' }));
    await act(wizard.getByRole('button', { name: 'Make Review constraints a decision' }));
    const preview = wizard.getByRole('button', { name: 'Preview process' });
    const connection = (n: number) => wizard.getByRole('group', { name: 'Connection ' + n, exact: true });
    await act(preview);
    await expect(wizard.getByRole('alert')).toHaveText('Keep or remove the connection from Review constraints to Approve work.');
    await act(wizard.getByRole('button', { name: 'Go to connection' }));
    await expect(connection(2)).toBeFocused();
    await connection(2).getByLabel('Connection label').fill('Yes');
    await act(preview);
    await expect(wizard.getByRole('alert')).toContainText('at least two distinctly labeled branches');
    await act(wizard.getByRole('button', { name: 'Go to step' }));
    await expect(wizard.getByRole('list', { name: 'Process steps' }).getByRole('listitem').nth(1)).toBeFocused();
    await act(wizard.getByRole('button', { name: 'Add branch from Review constraints' }));
    await expect(connection(4)).toBeFocused();
    await expect(connection(4).getByLabel('To').locator('option:checked')).toHaveText('Intake café request · line 1');
    await connection(4).getByLabel('Connection label').fill('No');
    await expect(wizard.getByRole('button', { name: 'Yes → Approve work' })).toBeVisible();
    await expect(wizard.getByRole('button', { name: 'No → Intake café request' })).toBeVisible();
    await act(preview);
    await expect(wizard.getByRole('alert')).toHaveText('Give Deliver result a continuation or mark it as an end.');
    await act(wizard.getByRole('button', { name: 'Go to step' }));
    await expect(wizard.getByRole('list', { name: 'Process steps' }).getByRole('listitem').nth(3)).toBeFocused();
    const end = wizard.getByLabel('Mark Deliver result as an end');
    if (input === 'keyboard') await end.press('Space');
    else await end.check();
    await act(preview);
    await wizard.getByText('Steps and connections', { exact: true }).click();
    await expect(wizard.getByRole('list', { name: 'Reviewed connections' }).getByRole('listitem')).toHaveText([
      'Intake café request → Review constraints', 'Review constraints → Approve work (Yes)',
      'Approve work → Deliver result', 'Review constraints → Intake café request (No)',
    ]);
    await act(wizard.getByRole('button', { name: 'Create process' }));
    await expect(page.getByTestId('rendered-diagram').locator('[data-element-kind="edge"]')).toHaveCount(4);
  });
}

test('F05: authored branch meaning and scene focus survive download with private notes excluded', async ({ page, browser }, info) => {
  const subtitle = 'Yes leads to Stage release. No leads to Repair, which loops back to Build & test. Staging and Review exchange feedback before Ship.';
  const focus = 'Release focus shows how staging and Review exchange feedback. The dashed connector has arrowheads at both ends to emphasize this exchange.';
  const project: StudioDocument = {
    ...createDocument(), title: 'Reviewed release', source: grouped, subtitle,
    design: { preset: 'custom', elements: { 'node:D': { shape: 'stadium' } } },
    storyboard: { version: 1, loop: false, scenes: [
      { ...createScene(), title: 'Overview', notes: privateNote },
      { ...createScene(), title: 'Release focus', notes: privateNote, camera: { mode: 'elements', keys: ['node:D', 'node:F'], padding: 56 } },
    ] },
  };
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({
    name: 'release.meridian.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(page.getByTestId('rendered-diagram')).toBeVisible();
  const inspect = page.getByLabel('Inspect an element');
  const connector = (await inspect.locator('option[value^="edge:D:F:"]').getAttribute('value'))!;
  await inspect.selectOption(connector);
  await page.getByLabel('Arrowheads', { exact: true }).selectOption('both');
  await page.getByLabel('Element line style', { exact: true }).selectOption('dashed');
  await page.getByRole('button', { name: 'Storyboard', exact: true }).click();
  const story = page.getByRole('region', { name: 'Presentation storyboard' });
  await story.locator('.sb-scene').filter({ hasText: 'Release focus' }).click();
  await story.getByLabel('Public scene description').fill(focus);
  await expect(story.getByLabel('Presenter notes')).toHaveValue(privateNote);
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = exportDialog(page);
  await dialog.getByRole('button', { name: /^Text outline/ }).click();
  const preview = dialog.getByLabel('Public text outline preview');
  await expect(preview).toContainText(subtitle);
  await expect(preview).toContainText(focus);
  const text = await download(page, () => dialog.getByRole('button', { name: 'Download text outline' }).click());
  const outline = await readFile((await text.path())!, 'utf8');
  expect(outline).toBe(`Reviewed release\n\n${subtitle}\n\n2. Release focus\n${focus}\n`);
  expect(outline).not.toContain(privateNote);
  await dialog.getByRole('button', { name: /^HTML Offline/ }).click();
  const html = await download(page, () => dialog.getByRole('button', { name: 'Download HTML' }).click());
  const htmlPath = info.outputPath('audience.html');
  await html.saveAs(htmlPath);
  expect(await readFile(htmlPath, 'utf8')).not.toContain(privateNote);
  const offline = await browser.newContext({ offline: true });
  try {
    const audience = await offline.newPage();
    await audience.goto(pathToFileURL(htmlPath).href);
    await audience.getByText('Read diagram description', { exact: true }).press('Space');
    await expect(audience.locator('.public-outline pre')).toBeVisible();
    await expect(audience.locator('.public-outline pre')).toContainText(focus);
    await audience.getByRole('button', { name: 'Next scene' }).click();
    await expect(audience.locator('#scene-title')).toHaveText('Release focus');
  } finally { await offline.close(); }
  await dialog.getByRole('button', { name: /^PowerPoint Widescreen/ }).click();
  await dialog.getByLabel('Pages').selectOption('scenes');
  const deck = await download(page, () => dialog.getByRole('button', { name: 'Download PPTX' }).click());
  const zip = await JSZip.loadAsync(await readFile((await deck.path())!));
  expect(await zip.file('ppt/slides/slide2.xml')!.async('text')).toContain(focus);
  const allXml = await Promise.all(zip.file(/\.xml$/).map(file => file.async('text')));
  expect(allXml.join('\n')).not.toContain(privateNote);
  await dialog.getByRole('button', { name: /^Project Editable/ }).click();
  const backup = await download(page, () => dialog.getByRole('button', { name: 'Download project' }).click());
  const restored = JSON.parse(await readFile((await backup.path())!, 'utf8'));
  expect(restored.source).toBe(grouped);
  expect(restored.storyboard.scenes[1]).toMatchObject({ notes: privateNote, publicDescription: focus });
});
