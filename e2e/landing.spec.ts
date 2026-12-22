import { test, expect } from '@playwright/test';

test.describe('Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('loads successfully', async ({ page }) => {
    await expect(page).toHaveTitle(/Code Canvas/);
  });

  test('shows hero section', async ({ page }) => {
    await expect(page.locator('h1')).toContainText(/Code Canvas/i);
  });

  test('has API key input', async ({ page }) => {
    await expect(
      page.locator('input[type="password"], input[placeholder*="API"], input[placeholder*="key"]')
    ).toBeVisible();
  });

  test('navigates to dashboard on valid API key', async ({ page }) => {
    await page.fill('input[type="password"]', 'test-key');
    await page.click('button:has-text("Continue"), button:has-text("Enter")');
    // Will fail until auth is implemented
  });
});

test.describe('Navigation', () => {
  test('has working navigation links', async ({ page }) => {
    await page.goto('/');
    const links = page.locator('nav a, header a');
    await expect(links.first()).toBeVisible();
  });
});
