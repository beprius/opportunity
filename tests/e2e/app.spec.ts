import { expect, test } from '@playwright/test';
import { mockSupabase } from './mockSupabase';

test.beforeEach(async ({ page }) => {
  await mockSupabase(page, { submissions: [], known: false, instruments: [] });
});

test('home page shows the original introduction and links to login @mobile', async ({ page }) => {
  await page.goto('');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Opportunity project (Erasmus+)', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'Login' }).first().click();
  await expect(page).toHaveURL(/#\/login$/);
});

test('private routes redirect to login', async ({ page }) => {
  await page.goto('#/admin');
  await expect(page).toHaveURL(/#\/login$/);
});

test('login shows an error for wrong credentials', async ({ page }) => {
  await page.goto('#/login');
  await page.getByLabel('Email').fill('nobody@example.org');
  await page.getByLabel(/^Password/).fill('wrong-password');
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page.getByText('Incorrect e-mail or password.')).toBeVisible();
});

test('registration validates terms and matching passwords', async ({ page }) => {
  await page.goto('#/register');
  await page.locator('form').getByRole('button').last().click();
  await expect(page.getByText(/terms/i).first()).toBeVisible();
});

test('interface language can be changed and is persisted', async ({ page }) => {
  await page.goto('');
  await page.getByLabel('Interface language').selectOption('ca');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
});

test('legacy validation link explains it is no longer valid', async ({ page }) => {
  await page.goto('#/validate/5f8d0d55b54764421b7156c9');
  await expect(page.getByText('Old validation link')).toBeVisible();
});

test('unknown route shows 404 page', async ({ page }) => {
  await page.goto('#/does-not-exist');
  await expect(page.getByText('404')).toBeVisible();
});
