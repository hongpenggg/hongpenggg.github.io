import AxeBuilder from '@axe-core/playwright';
import { board, boardReady, expect, openSite, projectButton, projectRows, test } from './fixtures';

const toggle = /^Switch to (dark|light) theme$/;

test('the chosen theme persists over a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openSite(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.getByRole('button', { name: toggle }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
});

test('reduced motion still shows each state', async ({ page, problems }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSite(page);
  await boardReady(page);

  const id = (await projectRows(page).nth(2).getAttribute('data-project'))!;
  await projectButton(page, id).focus();
  await expect(board(page)).toHaveAttribute('data-emblem', id);
  await expect(board(page)).toHaveAttribute('data-state', 'idle');
  expect(problems.console).toEqual([]);
});

test('without WebGL the name and screenshots remain', async ({ page, problems }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await openSite(page);

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hongpeng');
  await expect(page.locator('html')).not.toHaveAttribute('data-board', 'on');

  const first = projectRows(page).first();
  const id = (await first.getAttribute('data-project'))!;
  await projectButton(page, id).click();
  // Either the panel or the stage carries the screenshot.
  const shot = page.locator(`#project-${id} img, [data-testid="stage-slot"] img`);
  await expect(shot.filter({ visible: true }).first()).toBeVisible();
  await expect
    .poll(() =>
      shot
        .filter({ visible: true })
        .first()
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  expect(problems.console).toEqual([]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`axe finds no violations in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await openSite(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await projectRows(page).first().locator('h3 > button').click();
    await expect(projectRows(page).first().locator('h3 > button')).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) })),
    ).toEqual([]);
  });
}
