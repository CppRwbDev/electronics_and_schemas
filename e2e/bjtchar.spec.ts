import { expect, test } from '@playwright/test';

test('bjt-characteristics: MP42 input/output families, beta≈30, report', async ({ page }) => {
  await page.goto('/#/lab/bjt-characteristics');

  await expect(page.getByText('Model taxminiy')).toBeVisible();
  const live = page.locator('section.panel').filter({ hasText: 'β = Ic/Ib' });
  await page.getByLabel('UbemV').fill('300');
  const ibRow = live.getByRole('row', { name: 'I_B' });
  const icRow = live.getByRole('row', { name: 'I_C' });
  const betaRow = live.getByRole('row', { name: /β/ });
  const ibText = (await ibRow.textContent()) ?? '';
  const icText = (await icRow.textContent()) ?? '';
  const ibUa = parseFloat(ibText.match(/[\d.]+/)?.[0] ?? 'NaN');
  const icMa = parseFloat(icText.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(ibUa).toBeGreaterThan(20);
  expect(ibUa).toBeLessThan(500);
  expect(icMa).toBeGreaterThan(1);
  const betaText = (await betaRow.textContent()) ?? '';
  const beta = parseFloat(betaText.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(beta).toBeGreaterThan(20);
  expect(beta).toBeLessThan(45);

  await page.getByRole('button', { name: 'O‘lchash' }).click();
  await page.getByLabel('Rejim').selectOption('output');
  await page.getByRole('button', { name: '150 µA' }).click();
  await page.getByLabel('UceV').fill('8');
  await page.getByRole('button', { name: 'O‘lchash' }).click();
  const icOutText = (await live.getByRole('row', { name: 'I_C' }).textContent()) ?? '';
  const icOutMa = parseFloat(icOutText.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(icOutMa).toBeGreaterThan(3);
  expect(icOutMa).toBeLessThan(10);

  await expect(page.locator('.line-chart')).toBeVisible();

  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
  await expect(page.getByText('Talaba ismi')).toBeVisible();
  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();
});
