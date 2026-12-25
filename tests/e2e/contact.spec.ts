import type { Page } from '@playwright/test';
import { expect, FORMSPREE, openSite, test } from './fixtures';

async function send(page: Page) {
  await page.getByLabel('Name').fill('Ada');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Message').fill('Hello');
  await page.getByRole('button', { name: 'Send message' }).click();
}

test('confirms a sent message', async ({ page }) => {
  const bodies: unknown[] = [];
  await page.route(FORMSPREE, (route) => {
    bodies.push(route.request().postDataJSON());
    return route.fulfill({ status: 200, json: { ok: true } });
  });
  await openSite(page);
  await send(page);

  await expect(page.locator('#contact').getByRole('status')).not.toBeEmpty();
  await expect(page.getByLabel('Message')).toHaveValue('');
  expect(bodies).toEqual([
    {
      name: 'Ada',
      email: 'ada@example.com',
      message: 'Hello',
      _subject: 'Portfolio Contact: Message from Ada',
    },
  ]);
});

test('reports a failed message and keeps the draft', async ({ page }) => {
  await page.route(FORMSPREE, (route) => route.fulfill({ status: 500, json: {} }));
  await openSite(page);
  await send(page);

  await expect(page.locator('#contact').getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Message')).toHaveValue('Hello');
});
