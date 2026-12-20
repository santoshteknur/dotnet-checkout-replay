// Run against the combined Angular + ASP.NET Core container.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  await mkdir('screenshots', { recursive: true });
  for (const viewport of [{width: 1366, height: 900}, {width: 390, height: 844}]) {
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(10000);
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto('http://127.0.0.1:8080');
    const amount = page.getByRole('spinbutton');
    const receipts = page.getByRole('article');
    const send = async (name: string, status: number) => {
      const response = page.waitForResponse(r => r.url().endsWith('/api/checkout'));
      await page.getByRole('button', {name, exact: true}).click();
      assert.equal((await response).status(), status);
    };
    const capture = async (step: string) => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
      await page.screenshot({ path: 'screenshots/' + viewport.width + '-' + step + '.png', fullPage: true });
    };
    await send('Send checkout', 200);
    await receipts.getByText('Created · 1250 cents').waitFor();
    const first = await receipts.locator('code').allTextContents();
    assert.equal(first.length, 2);
    await send('Replay checkout', 200);
    await receipts.getByText('Replayed · 1250 cents').waitFor();
    assert.deepEqual(await receipts.first().locator('code').allTextContents(), first);
    await capture('replay');

    await amount.fill('1500');
    await send('Replay checkout', 409);
    assert.match(await page.getByRole('alert').innerText(), /original amount differs/);
    assert.equal(await receipts.count(), 2);
    await capture('conflict');
    await page.getByRole('button', {name: 'New order'}).click();
    await send('Send checkout', 200);
    await receipts.getByText('Created · 1500 cents').waitFor();
    assert.equal(await receipts.count(), 1);
    const fresh = await receipts.locator('code').allTextContents();
    assert.notEqual(first[0], fresh[0]);
    assert.notEqual(first[1], fresh[1]);
    assert.deepEqual(errors, []);
    console.log('Checkout verified at width', viewport.width);
    await page.close();
  }
} finally {
  await browser.close();
}
