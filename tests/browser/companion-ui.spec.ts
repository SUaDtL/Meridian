import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
const origin = 'https://companion.example.invalid';
const root = resolve('companion/dist');
const compiledFixture = '../../companion/.fixtures/dist/companion-fixture.js';

test('reviews the file locally, obtains consent, and recovers a downloaded result after stopping the wait', async ({ page }) => {
  await reviewRequest(page, 38n, '$0.000038 USD');
});

test('keeps the daily balance separate from the maximum charge on a phone', async ({ page }) => {
  await reviewRequest(page, 95n, '$0.000095 USD');
});

test('a session expiry clears the recovered proposal but a temporary outage keeps it', async ({ page }) => {
  await reviewRequest(page, 95n, '$0.000095 USD', 'refresh');
});

test('a session expiry during status lookup clears the request without generating', async ({ page }) => {
  await reviewRequest(page, 95n, '$0.000095 USD', 'status');
});

test('a session expiry on an empty ticket response clears consent before any request is shared', async ({ page }) => {
  await reviewRequest(page, 95n, '$0.000095 USD', 'ticket');
});

async function expectExpired(page: Page) {
  await expect(page.getByRole('link', { name: 'Sign in to the companion' })).toHaveAttribute('href', '/auth/login', { timeout: 2500 });
  await expect(page.getByRole('region', { name: 'What will be shared' })).toHaveCount(0, { timeout: 2000 });
  await expect(page.getByText('request.json', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download proposal' })).toHaveCount(0);
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByRole('alert')).toContainText('reopen the same request');
}

async function reviewRequest(page: Page, balance: bigint, expectedBalance: string, finish: 'logout' | 'refresh' | 'status' | 'ticket' = 'logout') {
  const { companionFixture, operation, policy }: typeof import('../support/companion-fixture') = await import(compiledFixture);
  const { request, bytes, requestHash, api, done, completed, settled, providerCalls, expire, close } = await companionFixture(origin, balance);
  const calls: Array<{ method: string; path: string; body?: unknown }> = [];
  const writes: Array<{ path: string; origin?: string; referer?: string }> = [];
  await page.route(`${origin}/**`, async route => {
    const incoming = route.request();
    const { pathname } = new URL(incoming.url());
    if (pathname.startsWith('/v1/')) {
      const method = incoming.method();
      const body = incoming.postData() ?? undefined;
      const headers = await incoming.allHeaders();
      if (method === 'POST') writes.push({ path: pathname, origin: headers.origin, referer: headers.referer });
      calls.push({ method, path: pathname, body: body ? JSON.parse(body) : undefined });
      const response = await api(new Request(incoming.url(), { method, body, headers }));
      if (method === 'POST' && pathname === '/v1/proposals') completed();
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
      return;
    }
    const html = pathname === '/review';
    if (!html && !/^\/assets\/[a-zA-Z0-9_-]+\.(?:css|js)$/.test(pathname)) return route.abort();
    const mime = html ? 'text/html' : pathname.endsWith('.css') ? 'text/css' : 'text/javascript';
    await route.fulfill({ headers: { 'content-type': mime, 'content-security-policy': "frame-ancestors 'none'" },
      body: await readFile(resolve(root, html ? 'index.html' : pathname.slice(1))) });
  });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(origin + '/review?draft=private#local');
    await expect(page.getByText('Isolated model fixture', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Generate proposal' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Check status' })).toHaveCount(0);
    const picker = page.getByLabel('Choose a Meridian request');
    await picker.setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"bad":true}') });
    await expect(page.getByRole('alert')).toContainText('valid Meridian assistant request file');
    await expect(page.getByRole('alert')).toBeInViewport();
    await picker.setInputFiles({ name: 'request.json', mimeType: 'application/json', buffer: bytes });
    const disclosure = page.getByRole('region', { name: 'What will be shared' });
    await expect(disclosure.getByText('Rename only the writable node.', { exact: true })).toBeVisible();
    await expect(page.getByText('request.json', { exact: true })).toBeVisible();
    await expect(disclosure.getByText('Service (aaaaaaaa)', { exact: false })).toContainText('Writable');
    await expect(disclosure.getByText('Service (bbbbbbbb)', { exact: false })).toContainText('Read-only context');
    const generate = page.getByRole('button', { name: 'Generate proposal' });
    const consent = page.getByRole('checkbox', { name: /maximum charge of \$0\.000038 USD/ });
    const budget = page.getByText('Available today', { exact: false });
    await expect(budget).toHaveText('Available today ' + expectedBalance, { timeout: 2500 });
    await expect(budget).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.acknowledgment .amount')).toHaveText('$0.000038 USD');
    await expect(generate).toBeDisabled();
    await expect(consent).not.toBeChecked();
    // With this two-node request, the scope and price fit together on a phone.
    await expect(disclosure).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.acknowledgment')).toBeInViewport({ ratio: 1, timeout: 2500 });
    await expect(generate).toBeInViewport({ ratio: 1 });
    expect(calls.map(call => call.method)).toEqual(['GET']);
    if (finish === 'status') {
      expire();
      await page.getByRole('button', { name: 'Check status' }).click();
      await expectExpired(page);
      expect(writes).toEqual([]);
      expect(providerCalls()).toBe(0);
      return;
    }
    if (finish === 'ticket') {
      await page.route(origin + '/v1/tickets', route => route.fulfill({ status: 401, body: '' }), { times: 1 });
      await consent.check();
      await generate.click();
      await expectExpired(page);
      expect(calls.map(call => call.path)).toEqual(['/v1/session']);
      expect(providerCalls()).toBe(0);
      return;
    }
    await consent.check();
    await generate.click();
    await expect.poll(() => writes[0], { timeout: 5000 }).toEqual({ path: '/v1/tickets', origin, referer: origin + '/' });
    await expect.poll(providerCalls).toBe(1);
    expect(calls[1]).toMatchObject({ method: 'POST', path: '/v1/tickets', body: {
      requestId: request.requestId, requestHash, acknowledgeBillableRequest: true,
      pricePolicyVersion: policy.version, acknowledgedMaxChargeMicrousd: '38',
    } });
    expect(JSON.stringify(calls[1])).not.toContain(request.instruction);
    expect(calls[2]).toMatchObject({ method: 'POST', path: '/v1/proposals', body: { request } });
    await page.getByRole('button', { name: 'Stop waiting' }).click();
    await expect(page.getByRole('alert')).toContainText('may have started and incurred a charge');
    await expect(generate).toBeDisabled();
    done();
    await settled;
    await page.getByRole('button', { name: 'Check status' }).click();
    await expect(page.getByRole('status')).toContainText('Charged $0.000009 USD.');
    if (finish === 'refresh') {
      const refresh = page.getByRole('button', { name: 'Refresh session' });
      await page.route(origin + '/v1/session', route => route.fulfill({ status: 503 }), { times: 1 });
      await refresh.click();
      await expect(page.getByRole('alert')).toContainText('session is unavailable');
      await expect(page.getByRole('button', { name: 'Download proposal' })).toBeEnabled();
      await expect(disclosure).toBeVisible();
      expire();
      await refresh.click();
      await expectExpired(page);
      expect(providerCalls()).toBe(1);
      return;
    }
    const downloadPending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download proposal' }).click();
    const download = await downloadPending;
    const filepath = await download.path();
    expect(download.suggestedFilename()).toBe('meridian-proposal.json');
    expect(JSON.parse(await readFile(filepath!, 'utf8'))).toMatchObject({
      requestId: request.requestId, requestHash, baseToken: request.baseToken, operations: [operation],
    });
    expect(providerCalls()).toBe(1);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('link', { name: 'Sign in to the companion' })).toHaveAttribute('href', '/auth/login');
    expect(writes).toEqual(['/v1/tickets', '/v1/proposals', '/v1/logout'].map(path => ({ path, origin, referer: origin + '/' })));
    await expect(disclosure).toHaveCount(0);
    await expect(page.getByText('request.json', { exact: true })).toHaveCount(0);
  } finally {
    done();
    if (providerCalls()) await settled;
    close();
  }
}
