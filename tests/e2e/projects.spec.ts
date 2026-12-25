import { board, boardReady, expect, openSite, projectButton, projectRows, test } from './fixtures';

const projectIds = (page: Parameters<typeof projectRows>[0]) =>
  projectRows(page).evaluateAll((rows) => rows.map((r) => r.getAttribute('data-project')!));

test('pointing at or focusing a project changes the emblem', async ({ page, hasTouch }) => {
  // Without animation, so that software WebGL keeps up with eleven emblems.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSite(page);
  await boardReady(page);
  const ids = await projectIds(page);

  for (const id of ids) {
    const button = projectButton(page, id);
    await button.scrollIntoViewIfNeeded();
    if (hasTouch) await button.focus();
    else await button.hover();
    await expect(board(page)).toHaveAttribute('data-emblem', id);
  }

  await projectButton(page, ids[0]!).focus();
  await expect(board(page)).toHaveAttribute('data-emblem', ids[0]!);
});

test('a project opens by click or tap, and only one stays open', async ({ page, hasTouch }) => {
  await openSite(page);
  const [first, second] = await projectIds(page);
  const press = async (id: string) => {
    const button = projectButton(page, id);
    if (hasTouch) await button.tap();
    else await button.click();
  };

  await press(first!);
  await expect(projectButton(page, first!)).toHaveAttribute('aria-expanded', 'true');
  const panel = page.locator(`#project-${first}`);
  await expect(panel.getByRole('img')).toBeVisible();
  await expect(panel.getByRole('link').first()).toHaveAttribute('href', /^https:/);

  await press(second!);
  await expect(projectButton(page, second!)).toHaveAttribute('aria-expanded', 'true');
  await expect(projectButton(page, first!)).toHaveAttribute('aria-expanded', 'false');
});

test('the keyboard reaches every project in order and opens one', async ({ page }) => {
  // Tab order is the subject here, and drawing every emblem in software is slow.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSite(page);
  const ids = await projectIds(page);
  const focusedProject = () =>
    page.evaluate(
      () => document.activeElement?.closest('li[data-project]')?.getAttribute('data-project') ?? '',
    );

  for (let i = 0; i < 20 && !(await focusedProject()); i++) await page.keyboard.press('Tab');

  // Closed panels must not hold tab stops, so each Tab lands on the next project.
  for (const id of ids) {
    await expect(projectButton(page, id)).toBeFocused();
    if (id !== ids.at(-1)) await page.keyboard.press('Tab');
  }

  const last = ids.at(-1)!;
  await page.keyboard.press('Enter');
  await expect(projectButton(page, last)).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(page.locator(`#project-${last} :focus`)).toHaveCount(1);
});

test('on touch screens the first project shows first and the last one last', async ({
  page,
  hasTouch,
}) => {
  test.skip(!hasTouch, 'Pointer devices use hover');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSite(page);
  await boardReady(page);
  const ids = await projectIds(page);

  await page.locator('#work').evaluate((el) => el.scrollIntoView());
  await expect(board(page)).toHaveAttribute('data-emblem', ids[0]!);
  await projectButton(page, ids.at(-1)!).evaluate((el) => el.scrollIntoView({ block: 'end' }));
  await expect(board(page)).toHaveAttribute('data-emblem', ids.at(-1)!);
});

test('keyboard focus is never hidden under the sticky disc', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'The disc only overlaps the list on narrow screens');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSite(page);
  const ids = await projectIds(page);
  await projectButton(page, ids[2]!).focus();
  await page.keyboard.press('Enter');
  await projectButton(page, ids.at(-1)!).focus();

  const target = page.locator(`#project-${ids[2]} a`).last();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Shift+Tab');
    if (await target.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(target).toBeFocused();
  const link = (await target.boundingBox())!;
  const disc = (await page.getByTestId('stage-slot').boundingBox())!;
  expect(link.y).toBeGreaterThanOrEqual(disc.y + disc.height);
});
