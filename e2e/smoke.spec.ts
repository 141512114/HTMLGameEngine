import { expect, test, type Locator, type Page } from '@playwright/test';

/** Collects uncaught errors, console errors and failed responses, so a test can assert the page stayed clean. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // Chrome logs failed loads without the URL; the response handler below names them instead.
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource'))
      errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  // Requests without any response (refused, blocked); aborts happen on normal navigation.
  page.on('requestfailed', (r) => {
    const reason = r.failure()?.errorText ?? '';
    if (!/ABORT/i.test(reason)) errors.push(`${reason} ${r.url()}`);
  });
  return errors;
}

/** Number of distinct colours on a 2D canvas; a blank or single-colour canvas gives 0 or 1. */
function colourCount(canvas: Locator): Promise<number> {
  return canvas.evaluate((el: HTMLCanvasElement) => {
    if (el.width === 0 || el.height === 0) return 0;
    const data = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data;
    const seen = new Set<number>();
    for (let i = 0; i < data.length; i += 4) {
      seen.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
    }
    return seen.size;
  });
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

test('editor builds a door rule and plays it', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('http://localhost:4200');
  await page.getByRole('button', { name: 'Beispiel öffnen' }).click();

  const rules = page.getByRole('region', { name: /^Regeln/ });
  await rules.getByRole('button', { name: '+ Regel' }).click();
  const row = rules.getByRole('group');
  await row.getByRole('combobox', { name: 'dann' }).selectOption('hide');
  // The example has no door; any object works for the rule.
  await expect(row).toHaveClass(/rule--problem/);
  await row.getByRole('combobox', { name: 'Objekt wählen' }).selectOption({ label: 'Münze 1' });
  await expect(row).not.toHaveClass(/rule--problem/);

  await page.getByRole('button', { name: 'Spielen' }).click();
  const game = page.getByRole('dialog', { name: 'Spiel' });
  await expect(game).toBeVisible();
  await page.waitForTimeout(1000);
  await page.keyboard.press('Escape');
  await expect(game).toBeHidden();

  // Autosave is debounced; reload until the saved project shows up and still holds the rule.
  await expect(async () => {
    await page.reload();
    await page.getByRole('button', { name: '„Beispielspiel“ öffnen' }).click({ timeout: 1000 });
    await expect(page.getByRole('region', { name: /^Regeln/ }).getByRole('group')).toBeVisible({
      timeout: 1000,
    });
  }).toPass();
  const saved = page.getByRole('region', { name: /^Regeln/ }).getByRole('group');
  await expect(saved.getByRole('combobox', { name: 'dann' })).toHaveValue('hide');
  await expect(saved).not.toHaveClass(/rule--problem/);
  expect(errors).toEqual([]);
});
