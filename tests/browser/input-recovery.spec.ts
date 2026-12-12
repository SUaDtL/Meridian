import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { createDocument, STORAGE_KEY } from '../../src/lib/storage';
import { ready } from './helpers';

function diagram(title: string) {
  return { ...createDocument(), title, source: 'flowchart LR\n  A[' + title + '] --> B[End]' };
}

async function seed(page: Page, ...projects: ReturnType<typeof diagram>[]) {
  await page.goto('/');
  await page.evaluate(({ key, projects }) => {
    localStorage.setItem(key, JSON.stringify({ version: 2, activeId: projects[0].id, documents: projects }));
    localStorage.setItem('meridian:last-opened', projects[0].id);
  }, { key: STORAGE_KEY, projects });
  await page.reload();
}

async function backup(page: Page, button: Locator) {
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  return JSON.parse(await readFile(await download.path(), 'utf8'));
}

test('Continue, Current and backup agree after removal, Undo and reload', async ({ page }) => {
  const current = diagram('Active');
  const survivor = diagram('Remaining');
  await seed(page, current, survivor);
  const manager = page.getByRole('dialog', { name: 'Your projects' });
  const openManager = () => page.getByRole('button', { name: 'Manage projects' }).click();
  async function removeCurrent() {
    await manager.getByRole('button', { name: 'Delete Active' }).click();
    await manager.getByRole('button', { name: 'Remove project' }).click();
    await expect(manager.locator('.project-row')).toHaveCount(1);
    await expect(manager.locator('.project-row.current')).toContainText('Remaining');
  }
  async function checkProject(project: typeof current) {
    await expect(page.getByRole('button', { name: 'Continue project: ' + project.title })).toBeVisible();
    await openManager();
    const row = manager.locator('.project-row.current');
    await expect(row.getByRole('button', { name: new RegExp(project.title + '.*Current') })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Duplicate current' })).toBeEnabled();
    const download = manager.getByRole('button', { name: 'Download current backup' });
    expect(await backup(page, download)).toMatchObject({ id: project.id, title: project.title, source: project.source });
    await manager.getByLabel('Search projects').fill('absent');
    await expect(download).toHaveCount(0);
    // Escape can clear an active native search field before it closes a dialog.
    await manager.getByRole('button', { name: 'Close dialog' }).click();
    await expect(manager).toHaveCount(0);
  }
  await openManager();
  await removeCurrent();
  await manager.getByRole('button', { name: 'Undo', exact: true }).click();
  await ready(page);
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await checkProject(current);
  await openManager();
  await removeCurrent();
  await page.keyboard.press('Escape');
  await checkProject(survivor);
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).documents.length, STORAGE_KEY)).toBe(1);
  await page.reload();
  await checkProject(survivor);
});

for (const rejected of ['oversized', 'invalid UTF-8']) {
  test('a rejected ' + rejected + ' table replacement identifies the input still in use', async ({ page }) => {
    await page.setViewportSize(rejected === 'oversized' ? { width: 320, height: 568 } : { width: 844, height: 390 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Systems and relationships', exact: true }).click();
    const dialog = page.getByRole('dialog');
    const file = dialog.getByLabel('Choose a CSV or TSV file');
    const text = dialog.getByLabel('Paste a relationship table');
    const delimiter = dialog.getByLabel('Delimiter');
    const tsv = 'from\tto\nFlow\tArchive';
    await file.setInputFiles({ name: 'old.tsv', mimeType: 'text/tab-separated-values', buffer: Buffer.from(tsv) });
    await expect(text).toHaveValue(tsv);
    await expect(delimiter).toHaveValue('\t');
    const read = dialog.getByRole('button', { name: 'Read table' });
    await read.click();
    const sample = dialog.getByRole('table', { name: 'First five data rows' });
    await expect(sample.getByRole('cell', { name: 'Archive' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Back to table input' }).click();
    await file.setInputFiles({ name: 'rejected.csv', mimeType: 'text/csv',
      buffer: rejected === 'oversized' ? Buffer.alloc(2_000_001) : Buffer.from([0x61, 0x2c, 0xc3, 0x28]) });
    await expect(dialog.getByRole('alert')).toBeInViewport({ ratio: 1 });
    await expect(file).toHaveValue('');
    await expect(dialog.getByRole('alert')).toContainText(/previous table/i);
    await expect(dialog.getByRole('alert')).toContainText(rejected === 'oversized' ? /2,000,000/ : /UTF-8/);
    await expect(text).toHaveValue(tsv);
    await expect(delimiter).toHaveValue('\t');
    const previous = dialog.getByRole('button', { name: 'Read previous table' });
    await expect(previous).toBeInViewport({ ratio: 1 });
    await previous.click();
    await expect(sample.getByRole('cell', { name: 'Archive' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Back to table input' }).click();
    await file.setInputFiles({ name: 'replacement.csv', mimeType: 'text/csv', buffer: Buffer.from('from,to\nStart,Finish') });
    await expect(delimiter).toHaveValue(',');
    await expect(text).toHaveValue('from,to\nStart,Finish');
    await expect(file).toHaveValue(/replacement\.csv$/);
    await read.click();
    await expect(sample.getByRole('cell', { name: 'Finish' })).toBeVisible();
    await expect(sample).not.toContainText('Archive');
    await dialog.getByRole('button', { name: 'Back to table input' }).click();
    await text.fill('from,to\nPlan,Publish');
    await expect(file).toHaveValue('');
    await read.click();
    await expect(sample.getByRole('cell', { name: 'Publish' })).toBeVisible();
    await expect(sample).not.toContainText('Finish');
    await dialog.getByRole('button', { name: 'Back to table input' }).click();
    await text.fill('from\tto\nDraft\tReview');
    await expect(delimiter).toHaveValue('\t');
    await read.click();
    await expect(sample.getByRole('cell', { name: 'Review' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Back to table input' }).click();
    await delimiter.selectOption(',');
    // A tab appears first in the heading, so an automatic guess would disagree.
    await text.fill('System\tname,to\nName\twith tab,Approved');
    await expect(delimiter).toHaveValue(',');
    await read.click();
    await expect(sample.getByRole('columnheader', { name: 'System name' })).toBeVisible();
    await expect(sample.getByRole('cell', { name: 'Name with tab' })).toBeVisible();
    await expect(sample.getByRole('cell', { name: 'Approved' })).toBeVisible();
  });
}

for (const replacement of ['CSV file', 'CSV paste', 'TSV file', 'TSV paste', 'manual semicolon', 'manual tab']) {
  test('chart format follows the replacement input for ' + replacement, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Chart values' }).click();
    const chart = page.getByRole('dialog');
    const file = chart.getByLabel('Chart data file');
    const paste = chart.getByLabel('Paste chart data');
    const format = chart.getByLabel('Data format');
    await file.setInputFiles({ name: 'original.json', mimeType: 'application/json', buffer: Buffer.from('[{"Old":"value"}]') });
    await expect(format).toHaveValue('json');
    const tsv = replacement.startsWith('TSV') || replacement === 'manual tab';
    const separator = tsv ? '\t' : replacement === 'manual semicolon' ? ';' : ',';
    // The comma in the manual cases must remain part of a single heading.
    const city = replacement.startsWith('manual') ? 'City, region' : 'City';
    const text = [[city, 'Visits'], ['Bergen', '20'], ['Oslo', '42']].map(row => row.join(separator)).join('\n');
    if (replacement.endsWith('file')) {
      await file.setInputFiles({ name: tsv ? 'new.TSV' : 'new.csv', mimeType: tsv ? 'text/tab-separated-values' : 'text/csv',
        buffer: Buffer.from(text) });
      await expect(paste).toHaveValue('');
    } else {
      if (replacement === 'manual semicolon') await format.selectOption(';');
      if (replacement === 'manual tab') await format.selectOption({ label: 'Tab-separated' });
      await paste.fill(text);
      await expect(file).toHaveValue('');
    }
    await expect(format).toHaveValue(separator);
    await chart.getByRole('button', { name: 'Read data' }).click();
    await expect(chart.getByRole('group', { name: 'Visits', exact: true })).toBeVisible();
    await expect(chart.getByRole('group', { name: city, exact: true })).toContainText('Bergen');
    await expect(chart.getByRole('group', { name: 'Old', exact: true })).toHaveCount(0);
  });
}

test('pasted JSON records replace a TSV file while preserving commas inside fields', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Chart values' }).click();
  const chart = page.getByRole('dialog');
  const file = chart.getByLabel('Chart data file');
  await file.setInputFiles({ name: 'initial.tsv', mimeType: 'text/tab-separated-values', buffer: Buffer.from('Old\tColumn\nA\t1') });
  await expect(chart.getByLabel('Data format')).toHaveValue('\t');
  await chart.getByLabel('Paste chart data').fill('[\n  {"City":"Bergen, Norway","Visits":20}\n]');
  await expect(chart.getByLabel('Data format')).toHaveValue('json');
  await expect(file).toHaveValue('');
  await chart.getByRole('button', { name: 'Read data' }).click();
  await expect(chart.getByRole('group', { name: 'City' })).toContainText('Bergen, Norway');
  await expect(chart.getByRole('group', { name: 'Old' })).toHaveCount(0);
});

for (const [screen, chunk] of [['Home', 'ExampleGallery'], ['Studio', 'Studio'], ['guided authoring', 'V3ProjectSession']]) {
  test('loading recovery offers only the relevant backup in ' + screen, async ({ page }) => {
    const project = diagram('Stored diagram');
    await seed(page, project);
    const asset = '**/assets/' + chunk + '-*.js';
    let interrupted = false;
    await page.route(asset, route => {
      interrupted = true;
      return route.abort('failed');
    });
    if (screen === 'Studio') {
      await page.getByRole('button', { name: 'Continue project: Stored diagram' }).click();
    } else if (screen === 'Home') {
      await page.getByRole('button', { name: 'Browse examples' }).click();
    } else {
      await page.getByRole('button', { name: 'Build with guidance' }).click();
      const builder = page.getByRole('dialog');
      await builder.getByLabel('Project title').fill('New process');
      await builder.getByLabel('Put one step on each line').fill('Open\nResolve');
      for (const name of ['Review connections', 'Preview process', 'Create process']) {
        await builder.getByRole('button', { name, exact: true }).click();
      }
    }
    const recovery = page.getByRole('alert');
    await expect(recovery).toContainText('could not finish loading');
    expect(interrupted).toBe(true);
    const download = recovery.getByRole('button', { name: 'Download project', exact: true });
    if (screen === 'Studio') {
      await expect(recovery).toContainText('unsaved changes');
      expect(await backup(page, download)).toEqual(project);
    } else {
      await expect(download).toHaveCount(0);
      await expect(recovery).not.toContainText('unsaved changes');
    }
    await page.unroute(asset);
    if (screen === 'Home') {
      await Promise.all([page.waitForEvent('load'), recovery.getByRole('button', { name: 'Reload Meridian' }).click()]);
      await page.getByRole('button', { name: 'Browse examples' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
    } else {
      await recovery.getByRole('button', { name: 'Back to home' }).click();
      await expect(page.getByRole('button', { name: 'Manage projects' })).toBeVisible();
      // A failed lazy module is cached for this page. Reload can request it again.
      await page.reload();
    }
    const title = screen === 'guided authoring' ? 'New process' : project.title;
    await page.getByRole('button', { name: 'Continue project: ' + title }).click();
    await ready(page);
    await expect(page.getByRole('button', { name: 'Edit heading', exact: true })).toContainText(title);
  });
}
