import { board, boardReady, expect, IDLE_TIMEOUT, openSite, projectRows, test } from './fixtures';

test('shows the content and section headings', async ({ page }) => {
  await openSite(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page).toHaveTitle(/Hongpeng/);
  for (const id of ['work', 'about', 'contact']) {
    await expect(page.locator(`#${id}`).getByRole('heading', { level: 2 })).toBeVisible();
  }
  await expect(projectRows(page)).toHaveCount(11);
});

test('loads cleanly, stays first party and lets the board rest', async ({ page, problems }) => {
  test.setTimeout(240_000);
  await openSite(page);
  await boardReady(page);
  await page.waitForLoadState('networkidle');

  // Walk the page so that lazy assets are requested too.
  for (const id of ['work', 'about', 'contact']) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  }
  await page.waitForLoadState('networkidle');
  await expect(board(page)).toHaveAttribute('data-state', 'idle', { timeout: IDLE_TIMEOUT });

  expect(problems.console).toEqual([]);
  expect(problems.failed).toEqual([]);
  expect(problems.thirdParty).toEqual([]);
});

test('keeps the first load under 500 kB', async ({ page }) => {
  // Bytes on the wire, so compression counts.
  const sizes: Promise<number>[] = [];
  page.on('requestfinished', (r) => sizes.push(r.sizes().then((size) => size.responseBodySize)));
  await openSite(page);
  await page.waitForLoadState('networkidle');
  const total = (await Promise.all(sizes)).reduce((a, b) => a + b, 0);
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThan(500_000);
});

for (const width of [360, 390, 768, 1024, 1440]) {
  test(`has no horizontal overflow at ${width}px`, async ({ page, isMobile }) => {
    // No touch device is this wide; the desktop project covers these widths.
    test.skip(isMobile && width > 768);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 900 });
    await openSite(page);
    await boardReady(page);
    await projectRows(page).first().locator('h3 > button').click();

    const overflow = await page.evaluate(() => {
      const viewport = document.documentElement.clientWidth;
      // Clipping can hide overflow from scrollWidth, so measure the content as well.
      const wide = [...document.querySelectorAll('h1,h2,h3,p,a,button,input,textarea,img,li')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 1 && (r.right > viewport + 1 || r.left < -1);
        })
        .map((el) => `${el.tagName} ${el.textContent?.trim().slice(0, 40)}`);
      return { page: document.documentElement.scrollWidth - viewport, wide };
    });
    expect(overflow).toEqual({ page: 0, wide: [] });
  });
}

for (const id of ['work', 'about', 'contact']) {
  test(`a link to #${id} opens at that section`, async ({ page }) => {
    await page.goto(`/#${id}`);
    await expect(page.locator(`#${id}`).getByRole('heading', { level: 2 })).toBeInViewport();
  });
}

test('serves the documents and share image', async ({ request }) => {
  for (const [path, type] of [
    ['/cv.pdf', 'application/pdf'],
    ['/troopdrop-paper.pdf', 'application/pdf'],
    ['/og.png', 'image/png'],
    ['/favicon.svg', 'image/svg+xml'],
  ] as const) {
    const response = await request.get(path);
    expect(response.headers()['content-type'], path).toContain(type);
  }
});
