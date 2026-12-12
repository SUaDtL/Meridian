import { expect, test } from '@playwright/test';
import { DRAWING, openExample, ready } from './helpers';

test('a transient empty editor during replacement preserves the last drawing, a settled clear forgets it', async ({ page }) => {
  await page.goto('/');
  await openExample(page);
  const drawing = page.locator(DRAWING);
  const original = await drawing.getAttribute('id');
  const editor = page.getByRole('textbox', { name: 'Mermaid source code' });
  const stats = page.locator('.source-stats');
  await expect(stats).toContainText(/nodes/);
  const error = page.locator('.render-status.error');
  await editor.click();
  const now = new Date('2026-01-01T08:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.valueOf() + 60_000));

  // Firefox can report the deletion and insertion of a replacement separately.
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  await expect(page.locator('.empty-canvas')).toBeVisible();
  await expect(drawing).toHaveCount(0);
  // The canvas and the metadata must both stop describing a deleted diagram,
  // even during the interval in which a paste can still replace it.
  await expect(stats).toHaveText('1 line');
  await page.keyboard.insertText('flowchart LR\n  broken[Missing');
  await expect(drawing).toBeVisible();
  await page.clock.runFor(350);
  await page.clock.resume();
  await expect(error).toContainText('Showing last valid diagram');
  await expect(drawing).toHaveAttribute('id', original!);
  await expect(error.getByRole('button', { name: 'Open source' })).toHaveCount(0, { timeout: 1500 });
  await page.getByRole('button', { name: 'Hide source panel' }).click();
  await error.getByRole('button', { name: 'Open source' }).click();
  await expect(editor).toBeFocused();

  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  await expect(page.locator('.empty-canvas')).toBeVisible();
  await page.clock.fastForward(1000);
  await expect(drawing).toHaveCount(0);
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Download PNG', exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await editor.fill('flowchart LR\n  another[Missing');
  await expect(error).toContainText('Source needs a correction');
  await expect(drawing).toHaveCount(0);
  await editor.fill('flowchart LR\n  Fixed --> Complete');
  await ready(page);
  await expect(drawing).toContainText('Complete');
});
