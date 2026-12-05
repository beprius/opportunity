import { expect, test } from '@playwright/test';
import { ACT_ID, loginAsResearcher } from './privateMock';

test.beforeEach(async ({ page }) => { await loginAsResearcher(page); });

test('researcher dashboard lists own activities with counts', async ({ page }) => {
  await page.goto('#/welcome');
  await expect(page.getByRole('heading', { name: 'Welcome, Demo' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Synthetic traditional games unit' })).toBeVisible();
  // researchers do not see the administration menu
  await expect(page.getByRole('link', { name: 'Admin panel' })).toHaveCount(0);
});

test('activity detail shows two links with QR, PRE/POST labels and pairing', async ({ page }) => {
  await page.goto(`#/activity/${ACT_ID}`);
  await expect(page.getByTestId('link-main')).toContainText(`#/q/${'a'.repeat(32)}`);
  await expect(page.getByTestId('link-ges')).toContainText(`#/q/${'b'.repeat(32)}`);
  await expect(page.getByRole('img', { name: /QR code of/ })).toHaveCount(2);
  await expect(page.getByText('PRE-S1').first()).toBeVisible();
  await expect(page.getByText('CATCH: OK').first()).toBeVisible();
  await expect(page.getByText('CATCH: NOT OK').first()).toBeVisible();
});

test('export downloads an XLSX file', async ({ page }) => {
  await page.goto(`#/activity/${ACT_ID}`);
  await page.getByRole('button', { name: 'Export' }).first().click();
  const download = page.waitForEvent('download');
  await page.getByTestId('export-run').click();
  expect((await download).suggestedFilename()).toMatch(/^Synthetic_traditional_games_unit_\d{4}-\d{2}-\d{2}\.xlsx$/);
});

test('results page renders charts and N', async ({ page }) => {
  await page.goto(`#/result/${ACT_ID}`);
  await expect(page.getByText('Pending scientific validation')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Social Inclusion' }).first()).toBeVisible();
  await expect(page.getByText('N = 4').first()).toBeVisible();
});

test('supervisor-only pages are refused to researchers', async ({ page }) => {
  await page.goto('#/admin');
  await expect(page.getByText('This section is only available to supervisors.')).toBeVisible();
});
