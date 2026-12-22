import { test, expect } from '@playwright/test';

test.describe('Translation Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/translate');
  });

  test('shows translation workspace', async ({ page }) => {
    await expect(page.locator('h1')).toContainText(/Translate/i);
  });

  test('has Monaco editor for input', async ({ page }) => {
    await expect(page.locator('.monaco-editor')).toBeVisible();
  });

  test('has language selector', async ({ page }) => {
    await expect(page.locator('select, [role="combobox"]')).toBeVisible();
  });

  test('has model selector', async ({ page }) => {
    await expect(page.locator('text=Model, text=Select Model')).toBeVisible();
  });

  test('has translate button', async ({ page }) => {
    await expect(page.locator('button:has-text("Translate")')).toBeVisible();
  });
});

test.describe('Code Translation Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/translate');
  });

  test('translates JavaScript to TypeScript', async ({ page }) => {
    const editor = page.locator('.monaco-editor').first();
    await editor.click();
    await page.keyboard.type('const add = (a, b) => a + b;');
    await page.selectOption('select', 'typescript');
    await page.click('button:has-text("Translate")');
    await expect(page.locator('.monaco-editor').nth(1)).toContainText('const add');
  });

  test('shows loading state during translation', async ({ page }) => {
    const editor = page.locator('.monaco-editor').first();
    await editor.click();
    await page.keyboard.type('const x = 1;');
    await page.click('button:has-text("Translate")');
    await expect(page.locator('text=Translating, .spinner, [aria-busy="true"]')).toBeVisible();
  });
});
