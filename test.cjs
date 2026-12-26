const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

test('the compiled app opens and navigates to the queue without network or playback', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, channel: 'chromium' });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (!['index.html', 'app.js', 'app.css'].includes(file) && !file.startsWith('static/')) return route.abort();
    return route.fulfill({ path: path.resolve('dist', file) });
  });
  await page.addInitScript(() => {
    const element = { bind() {}, unbind() {}, jPlayer() { return this; } };
    window.$ = () => element;
    window.$.jPlayer = { event: { ended: 'ended', timeupdate: 'timeupdate' } };
  });
  await page.goto('http://localhost/');
  assert.deepEqual(errors, []);
  assert.equal(await page.locator('.player-page').count(), 1);
  await page.locator('.player-page a').click({ timeout: 3000 });
  const items = page.locator('.components-listitem');
  await items.first().waitFor({ timeout: 3000 });
  assert.ok(await items.count() > 0);
  assert.deepEqual(errors, []);
});
