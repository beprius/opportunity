import { expect, test, type Page } from '@playwright/test';
import { GES_TOKEN, LEGACY_ID, TOKEN, mockSupabase, type MockState } from './mockSupabase';

async function identify(page: Page, code = 'AbCd', birth = { d: '3', m: '4', y: '2012' }) {
  await page.getByTestId('q-next').click(); // language step
  await page.getByTestId('q-code').fill(code);
  await page.getByTestId('q-day').selectOption(birth.d);
  await page.getByTestId('q-month').selectOption(birth.m);
  await page.getByTestId('q-year').selectOption(birth.y);
  await page.getByTestId('q-next').click();
}

async function answerAllRadios(page: Page, groupPrefix: string, optionIndex = 1) {
  const groups = page.locator(`fieldset:has(input[name^="${groupPrefix}"])`);
  const n = await groups.count();
  for (let i = 0; i < n; i++) await groups.nth(i).locator('label').nth(optionIndex).click();
}

test.describe('public questionnaire', () => {
  test('complete flow for a new young participant (CATCH + NATGEN + GES, traditional games) @mobile', async ({ page }) => {
    const state: MockState = { submissions: [], known: false, instruments: ['CATCH', 'NATGEN', 'GES'] };
    await mockSupabase(page, state);
    await page.goto(`#/q/${TOKEN}`);
    await expect(page.getByTestId('q-language')).toBeVisible();
    // All 10 languages have the complete instrument content (Catalan items added by decision Q-12).
    const options = await page.getByTestId('q-language').locator('option').allTextContents();
    expect(options).toEqual(expect.arrayContaining(['English', 'Català', 'Español', 'Français', 'Italiano', 'Português', 'Hrvatski', 'Polski', 'Русский', 'العربية']));

    await identify(page);
    // personal information
    await page.getByLabel('Female').check({ force: true });
    for (const id of ['birthCountry', 'fatherBirthCountry', 'motherBirthCountry', 'motherTongue']) await page.getByTestId(`q-${id}`).fill('Andorra');
    await page.getByTestId('q-next').click();

    // CATCH – young + games variant
    await expect(page.getByRole('heading', { name: 'CATCH' })).toBeVisible();
    // trying to continue without answering shows the errors
    await page.getByTestId('q-next').click();
    await expect(page.getByText('Please answer all the questions marked in red.')).toBeVisible();
    await answerAllRadios(page, 'CATCH_', 3);
    await page.getByTestId('q-next').click();
    await expect(page.getByRole('heading', { name: 'NATGEN' })).toBeVisible();
    await answerAllRadios(page, 'NATGEN_', 0);
    await page.getByTestId('q-next').click();
    await expect(page.getByRole('heading', { name: 'GES' })).toBeVisible();
    await answerAllRadios(page, 'GES_', 6);
    await page.getByTestId('q-next').click();
    await answerAllRadios(page, 'difficulty', 2);
    await page.getByTestId('q-submit').click();
    await expect(page).toHaveURL(/#\/thanks$/);

    expect(state.submissions).toHaveLength(1);
    const p = state.submissions[0]!;
    expect(p).toMatchObject({ code: 'abcd', birth_date: '2012-04-03', lang: 'en', difficulty: 2, gender: 'female', birth_country: 'Andorra' });
    expect(p.catch).toEqual(Array(19).fill(3));
    expect(p.natgen).toEqual(Array(15).fill(0));
    expect(p.ges).toEqual([7, 7, 7, 7, 7]);
  });

  test('returning participant skips personal data and retry does not duplicate', async ({ page }) => {
    const state: MockState = { submissions: [], known: true, instruments: ['GES'], failFirstSubmit: true };
    await mockSupabase(page, state);
    await page.goto(`#/q/${GES_TOKEN}`);
    await identify(page, 'wxyz', { d: '1', m: '1', y: '1990' });
    await expect(page.getByRole('heading', { name: 'GES' })).toBeVisible();
    await answerAllRadios(page, 'GES_', 0);
    await page.getByTestId('q-next').click();
    await answerAllRadios(page, 'difficulty', 0);
    await page.getByTestId('q-submit').click();
    await expect(page.getByText('you can press the button again safely')).toBeVisible();
    await page.getByTestId('q-submit').click();
    await expect(page).toHaveURL(/#\/thanks$/);
    expect(state.submissions).toHaveLength(1);
    expect(state.submissions[0]).not.toHaveProperty('gender');
    expect(state.submissions[0]!.ges).toEqual([1, 1, 1, 1, 1]);
  });

  test('Arabic questionnaire is right-to-left', async ({ page }) => {
    await mockSupabase(page, { submissions: [], known: false, instruments: ['CATCH'] });
    await page.goto(`#/q/${TOKEN}`);
    await page.getByTestId('q-language').selectOption('ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  });

  test('invalid token shows a clear message', async ({ page }) => {
    await mockSupabase(page, { submissions: [], known: false, instruments: [] });
    await page.goto(`#/q/${'c'.repeat(32)}`);
    await expect(page.getByText('Questionnaire not available')).toBeVisible();
  });

  test('legacy QR path URL (…/q/<ObjectId>/s) is redirected to the secure GES link', async ({ page, baseURL }) => {
    await mockSupabase(page, { submissions: [], known: false, instruments: [] });
    await page.goto(`${baseURL}q/${LEGACY_ID}/s`);
    await expect(page).toHaveURL(new RegExp(`#/q/${GES_TOKEN}$`));
    await expect(page.getByTestId('q-language')).toBeVisible();
  });
});
