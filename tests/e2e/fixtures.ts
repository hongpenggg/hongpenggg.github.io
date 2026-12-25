import { test as base, expect, type Page } from '@playwright/test';

export const FORMSPREE = 'https://formspree.io/**';

interface Problems {
  console: string[];
  failed: string[];
  thirdParty: string[];
}

export const test = base.extend<{ problems: Problems }>({
  problems: [
    async ({ context, baseURL }, use) => {
      const origin = new URL(baseURL!).origin;
      const problems: Problems = { console: [], failed: [], thirdParty: [] };
      const external = (url: URL) => /^https?:$/.test(url.protocol) && url.origin !== origin;

      // Nothing leaves the machine. Form tests add a page route, which takes precedence.
      await context.route(external, (route) => route.abort());
      context.on('request', (r) => {
        if (external(new URL(r.url()))) problems.thirdParty.push(r.url());
      });
      context.on('requestfailed', (r) => {
        if (!external(new URL(r.url()))) {
          problems.failed.push(`${r.url()} ${r.failure()?.errorText ?? ''}`);
        }
      });
      context.on('response', (r) => {
        if (!external(new URL(r.url())) && r.status() >= 400) {
          problems.failed.push(`${r.url()} ${r.status()}`);
        }
      });
      context.on('console', (m) => {
        if (m.type() === 'error') problems.console.push(m.text());
      });
      context.on('weberror', (e) => problems.console.push(e.error().message));

      await use(problems);
    },
    { auto: true },
  ],
});

export { expect };

// The load sweep takes seconds to draw when WebGL is emulated on the CPU.
export const IDLE_TIMEOUT = 90_000;

export const board = (page: Page) => page.getByTestId('board');

export async function openSite(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
}

export async function boardReady(page: Page) {
  await expect(page.locator('html')).toHaveAttribute('data-board', 'on');
  await expect(board(page)).toHaveAttribute('data-state', 'idle', { timeout: IDLE_TIMEOUT });
}

export const projectRows = (page: Page) => page.locator('li[data-project]');
export const projectButton = (page: Page, id: string) =>
  page.locator(`li[data-project="${id}"] h3 > button`);
