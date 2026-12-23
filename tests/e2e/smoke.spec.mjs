// @ts-check
import { test, expect } from '@playwright/test';

test.describe('M2 Evergreen E2E Smoke Suite', () => {
  test('app loads cleanly without fatal console errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('#root')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('health endpoint returns ok', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.status).toBe('ok');
  });

  test('login screen keeps Remember Me unchecked by default when auth gate renders', async ({ page }) => {
    await page.goto('/');
    const rememberBox = page.locator('input[type="checkbox"]').first();
    if (await rememberBox.count() > 0 && await rememberBox.isVisible()) {
      await expect(rememberBox).not.toBeChecked();
    }
  });
});
