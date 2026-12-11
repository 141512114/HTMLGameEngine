import { expect, test, type Page } from '@playwright/test';
import { colourCount } from './canvas';

/** Collects uncaught errors and console errors, so a test can assert the page stayed clean. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

test('engine demo draws the level', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('http://localhost:5173/dev/index.html');
  // Tiles and sprites give many colours; an empty or cleared canvas gives one.
  await expect.poll(() => colourCount(page.locator('#game'))).toBeGreaterThan(10);
  expect(errors).toEqual([]);
});

test('editor opens the example, plays it and returns on Escape', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('http://localhost:4200');
  // A fresh browser profile has no projects yet and starts on "Meine Projekte".
  await page.getByRole('button', { name: 'Beispiel öffnen' }).click();
  await page.getByRole('button', { name: 'Spielen' }).click();

  const game = page.getByRole('dialog', { name: 'Spiel' });
  await expect(game).toBeVisible();
  await expect.poll(() => colourCount(game.locator('canvas'))).toBeGreaterThan(10);

  await page.keyboard.press('Escape');
  await expect(game).toBeHidden();
  await expect(page.getByRole('button', { name: 'Spielen' })).toBeFocused();
  expect(errors).toEqual([]);
});
