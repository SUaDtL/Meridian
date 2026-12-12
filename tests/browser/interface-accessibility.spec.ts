import { expect, test } from '@playwright/test';
import { openExample } from './helpers';

test('returning to Home follows the visible project order by keyboard at both widths', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const manage = page.getByRole('button', { name: 'Manage projects' });
  const start = page.getByRole('button', { name: 'Start from scratch' });
  const resume = page.getByRole('button', { name: 'Continue project: Edge to cloud' });
  await manage.press('Tab');
  await expect(start).toBeFocused();
  await openExample(page);
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(resume).toBeVisible();
  await manage.press('Tab');
  await expect(resume).toBeFocused({ timeout: 2000 });
  await expect(resume).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Tab');
  await expect(start).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(resume).toBeFocused();

  const primary = page.getByRole('heading', { level: 1 });
  await expect(primary).toHaveText('Recent projects');
  await page.setViewportSize({ width: 801, height: 700 });
  await expect(primary).toHaveText('New project');
  await expect(resume).toBeFocused();
  await manage.press('Tab');
  await expect(start).toBeFocused();
  await page.setViewportSize({ width: 800, height: 700 });
  await expect(primary).toHaveText('Recent projects');
  await expect(start).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(resume).toBeFocused();
});

test('larger text keeps source actions and inspector choices inside their panels', async ({ page }) => {
  await page.goto('/');
  await openExample(page);
  await page.addStyleTag({ content: `
    .source-actions :is(.button, .source-stats), .inspector-mode button, .mi-tabs button {
      font-size: 16px !important;
    }` });
  const overflow: string[] = [];
  for (const width of [801, 900, 1024, 1180, 1280, 1366, 1440]) {
    await page.setViewportSize({ width, height: 720 });
    const regions = page.locator('.source-actions, .inspector-mode, .mi-tabs');
    await expect(regions).toHaveCount(3);
    for (const region of await regions.all()) {
      await expect(region).toBeInViewport({ ratio: 0.99 });
      const clipped = await region.evaluate(el => {
        const box = el.getBoundingClientRect();
        const buttons = [...el.querySelectorAll('button')];
        return (el.scrollWidth > el.clientWidth + 1 || buttons.some(button => {
          const r = button.getBoundingClientRect();
          return r.left < box.left - 1 || r.right > box.right + 1 ||
            button.scrollWidth > button.clientWidth + 1;
        })) ? el.className : null;
      });
      if (clipped) overflow.push(`${width}px ${clipped}`);
    }
  }
  expect(overflow).toEqual([]);
  const render = page.getByRole('button', { name: 'Render now' });
  await expect(render).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 801, height: 600 });
  await page.getByRole('button', { name: 'Storyboard', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Create first scene' })).toBeInViewport();
});

test('each arrow press resizes the focused panel even before the next animation frame', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Start from scratch' }).click();
  await expect(page.getByRole('textbox', { name: 'Mermaid source code' })).toBeVisible();
  for (const [side, key, start] of [['source', 'ArrowLeft', 590], ['inspector', 'ArrowRight', 310]] as const) {
    const handle = page.getByRole('separator', { name: 'Resize ' + side + ' panel' });
    const width = () => handle.evaluate(el => Math.round(el.parentElement!.getBoundingClientRect().width));
    await expect(handle).toHaveAttribute('aria-valuenow', String(start));
    await handle.focus();
    for (let step = 0; step < 5; step++) await page.keyboard.press(key);
    const expected = start - 5 * 16;
    await expect.poll(width, { timeout: 2500 }).toBe(expected);
    await expect(handle).toHaveAttribute('aria-valuenow', String(expected));
    await handle.press('Home');
    await expect.poll(width).toBe(start);
    await expect(handle).toHaveAttribute('aria-valuenow', String(start));
  }
});

test('a narrow saved editor keeps the width and rendering controls separate', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('meridian:panel:source', '220'));
  await openExample(page);
  await page.addStyleTag({ content: '.panel-heading :is(button, strong) { font-size: 16px !important; }' });
  const separator = page.getByRole('separator', { name: 'Resize source panel' });
  await expect(separator).toHaveAttribute('aria-valuenow', '220');
  const widen = page.getByRole('button', { name: 'Widen editor' });
  for (const name of ['Live', 'Paused']) {
    const toggle = page.getByRole('button', { name, exact: true });
    await expect(toggle).toBeInViewport({ ratio: 1 });
    const bounds = await widen.boundingBox();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual((await toggle.boundingBox())!.x);
    await toggle.click();
  }
  await expect(page.getByRole('button', { name: 'Live', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await widen.press('Enter');
  await expect(page.getByRole('button', { name: 'Auto width' })).toBeVisible();
  await expect.poll(async () => Number(await separator.getAttribute('aria-valuenow'))).toBeGreaterThan(525);
});

test('the editable source is named, keyboard reachable and scrolls with the caret', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 515 });
  await page.goto('/');
  await openExample(page);
  const editor = page.locator('.editor-wrap .cm-content');
  await expect(editor).toHaveAccessibleName('Mermaid source code', { timeout: 2000 });
  await expect(editor).toHaveAttribute('aria-multiline', 'true');
  await page.getByRole('button', { name: 'Widen editor' }).focus();
  for (let i = 0; i < 5 && !await editor.evaluate(node => node === document.activeElement); i++)
    await page.keyboard.press('Tab');
  await expect(editor).toBeFocused();
  await editor.press('Control+End');
  await expect.poll(() => page.locator('.cm-scroller').evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  await expect(editor.locator('.cm-line').filter({ hasText: 'classDef default' })).toBeInViewport({ ratio: 1 });
  await editor.press('Control+Home');
  await expect(editor.locator('.cm-line').filter({ hasText: 'flowchart LR' })).toBeInViewport({ ratio: 1 });
});

test('scene previews stop advertising edit actions and restore them on exit', async ({ page }) => {
  await page.goto('/');
  await openExample(page);
  const frame = page.locator('[data-meridian-export]').first();
  const target = frame.locator('[data-element-key="node:gateway"]');
  await expect(target).toHaveAttribute('role', 'button');
  await expect(target).toHaveAttribute('aria-label', /^Select /);
  await page.getByRole('button', { name: 'Storyboard', exact: true }).click();
  await page.getByRole('button', { name: 'Create first scene' }).click();
  await expect(frame).toHaveAttribute('data-story-scene');
  await expect(frame.locator('[data-element-key]:is([role="button"], [aria-pressed], [aria-label^="Select "])')).toHaveCount(0, { timeout: 2000 });
  await expect(frame).toHaveAttribute('role', 'img');
  await expect(frame).toHaveAccessibleName('Edge to cloud');
  await expect(target).toHaveAttribute('tabindex', '-1');
  await page.getByRole('button', { name: 'End scene preview' }).click();
  await expect(frame).toHaveAttribute('role', 'group');
  await expect(target).toHaveAttribute('role', 'button');
  await expect(target).toHaveAttribute('tabindex', '0');
  await expect(target).toHaveAttribute('aria-label', /^Select /);
  await target.press('Enter');
  await expect(target).toHaveAttribute('aria-pressed', 'true');
});

test('modal buttons announce their destination and regain focus after pointer and keyboard use', async ({ page }) => {
  await page.goto('/');
  await openExample(page);
  for (const name of ['Edit heading', 'Export', 'Open projects', 'Open guide', 'Commands']) {
    const trigger = page.getByRole('button', { name, exact: true });
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog', { timeout: 2000 });
    for (const action of ['pointer', 'keyboard']) {
      if (action === 'pointer') await trigger.click();
      else await trigger.press('Enter');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    }
  }
});

test('a new phone project opens directly in the editor and the canvas shows the first drawing', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Start from scratch' }).click();
  await expect(page.getByRole('button', { name: 'Source', exact: true })).toHaveAttribute('aria-current', 'page', { timeout: 3000 });
  const editor = page.getByRole('textbox', { name: 'Mermaid source code' });
  await expect(editor).toBeInViewport();
  await expect(editor).toHaveText('');
  await editor.click();
  await page.keyboard.insertText('flowchart LR\n  Sign --> Deliver');
  await page.getByRole('button', { name: 'Canvas', exact: true }).click();
  await expect(page.getByTestId('rendered-diagram')).toContainText('Deliver');
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: /^Continue project:/ }).click();
  await expect(page.getByRole('button', { name: 'Canvas', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('the process field stays put while typing and clearing the first step', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Build with guidance' }).click();
  const dialog = page.getByRole('dialog');
  const steps = dialog.getByLabel('Put one step on each line');
  const choices = dialog.getByRole('navigation', { name: 'Other project types' });
  const position = () => steps.evaluate(el => el.getBoundingClientRect().top);
  for (const [width, height] of [[1366, 768], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await steps.focus();
    await expect(choices).toBeVisible();
    const start = await position();
    await steps.press('A');
    await expect(steps).toBeFocused();
    await expect(dialog.getByText(/Unreviewed steps stay in this session/)).toBeVisible();
    expect(Math.abs(await position() - start)).toBeLessThanOrEqual(1);
    await steps.press('Backspace');
    await expect(choices).toBeVisible();
    expect(Math.abs(await position() - start)).toBeLessThanOrEqual(1);
  }
});

for (const size of [{ width: 712, height: 402 }, { width: 320, height: 568 }]) {
  test(`process entry keeps the decision and validation in view at ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await page.getByRole('button', { name: 'Build with guidance' }).click();
    const dialog = page.getByRole('dialog', { name: 'Build with guidance' });
    const title = dialog.getByLabel('Project title');
    const steps = dialog.getByLabel('Put one step on each line');
    const next = dialog.getByRole('button', { name: 'Review connections' });
    await expect(next).toBeInViewport({ ratio: 1, timeout: 2500 });
    await next.click();
    const alert = dialog.getByRole('alert');
    await expect(alert).toHaveText('Enter between 1 and 200 process steps.');
    await expect(alert).toBeInViewport({ ratio: 1 });
    await title.fill('Review');
    await steps.fill('Receive\nReview\nSend');
    await expect(alert).toHaveCount(0);
    await dialog.locator('.modal-body').evaluate(el => el.scrollTop = 0);
    await expect(steps).toBeInViewport({ ratio: 1, timeout: 2500 });
    await expect(dialog.getByText(/Unreviewed steps stay in this session/)).toBeInViewport({ ratio: 1, timeout: 2500 });
    await steps.press('Tab');
    await expect(next).toBeFocused({ timeout: 2500 });
    const body = dialog.locator('.modal-body');
    for (const end of [true, false]) {
      await body.evaluate((el, bottom) => el.scrollTop = bottom ? el.scrollHeight : 0, end);
      await expect(next).toBeInViewport({ ratio: 1 });
    }
    await title.press('Enter');
    await expect(dialog.getByRole('heading', { name: 'Connections' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Back to steps' }).click();
    await expect(steps).toHaveValue('Receive\nReview\nSend');
    await expect(next).toBeInViewport({ ratio: 1 });
    await next.click();
    await expect(dialog.getByRole('button', { name: 'Preview process' })).toBeInViewport({ ratio: 1 });
  });
}

test('builder steps have a single, focused heading and show the top of the new step', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const dialog = page.getByRole('dialog');
  const checkStep = async (title: string) => {
    const heading = dialog.getByRole('heading', { level: 2 });
    await expect(heading).toHaveText(title, { timeout: 3000 });
    await expect(heading).toBeFocused();
    await expect(dialog.getByRole('heading', { name: title, exact: true })).toHaveCount(1);
    await expect(dialog.locator('.modal-body')).toHaveJSProperty('scrollTop', 0);
  };
  await page.getByRole('button', { name: 'Build with guidance' }).click();
  await dialog.getByLabel('Project title').fill('Review');
  await dialog.locator('[name=process-steps]').fill('Receive\nRead\nReturn\nArchive\nClose');
  await dialog.getByRole('button', { name: 'Review connections' }).click();
  await checkStep('Connections');
  await dialog.locator('.modal-body').evaluate(el => el.scrollTop = el.scrollHeight);
  await dialog.getByRole('button', { name: 'Preview process' }).click();
  await checkStep('Process preview');
  await expect(dialog).toHaveAccessibleName('Build with guidance');
  await dialog.getByRole('button', { name: 'Back to connections' }).click();
  await checkStep('Connections');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Chart values' }).click();
  await dialog.getByLabel('Paste chart data').fill('Team,Items\nNorth,4\nWest,9');
  await dialog.getByRole('button', { name: 'Read data' }).click();
  await checkStep('Chart columns');
  await dialog.getByRole('group', { name: 'Items', exact: true }).getByLabel('Type').selectOption('number');
  await dialog.getByRole('button', { name: 'Confirm columns' }).click();
  await checkStep('Map fields');
  await dialog.getByLabel('Title', { exact: true }).fill('Items by team');
  await dialog.getByRole('button', { name: 'Review chart' }).click();
  await checkStep('Review chart');
  await expect(dialog).toHaveAccessibleName('Chart values');
  await dialog.getByRole('button', { name: 'Back to mapping' }).click();
  await checkStep('Map fields');
});
