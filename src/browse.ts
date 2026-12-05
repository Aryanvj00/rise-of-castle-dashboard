import type { Browser } from 'playwright';
import { BASE_URL } from './kop.js';

/**
 * Opens a store page while logged in (the site reads the login from the `site-token` cookie)
 * and stays there for `seconds`.
 *  - '/en'          home page: completes the "Browse" points task (needs ~5s)
 *  - '/integral/en' rewards page: loads the 7-day calendar the way a real visit does
 */
export async function visitStorePage(browser: Browser, bearer: string, path: string, seconds: number): Promise<void> {
  const context = await browser.newContext({ locale: 'en-GB' });
  try {
    const domain = new URL(BASE_URL).hostname;
    await context.addCookies([
      { name: 'site-token', value: encodeURIComponent(bearer), domain, path: '/', secure: true },
      { name: 'lang', value: 'en', domain, path: '/' },
    ]);
    const page = await context.newPage();
    await page.goto(BASE_URL + path, { waitUntil: 'networkidle', timeout: 60_000 });
    await page.waitForTimeout(seconds * 1000);
  } finally {
    await context.close();
  }
}
