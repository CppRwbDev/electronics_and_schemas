import { expect, test, type Page } from '@playwright/test';

async function connect(page: Page, a: string, b: string) {
  await page.locator(`[data-testid="term-${a}"]`).click();
  await page.locator(`[data-testid="term-${b}"]`).click();
}

test('bjt junctions: BE forward ~0.7 V/5 mA, reverse ~0, KE blocks, report', async ({ page }) => {
  await page.goto('/#/lab/bjt-junctions');
  await page.getByLabel('Tranzistor').selectOption('bd137');
  await page.getByLabel('Manba U').fill('1.2');
  await page.getByLabel('Reostat R').fill('100');

  // NPN BD137, BE forward: B -> IN(+), E -> OUT(-)
  await connect(page, 'B', 'IN');
  await connect(page, 'E', 'OUT');

  const results = page.locator('section.panel', { hasText: 'Natijalar' });
  // PDF tables 1-2: forward junction ~0.7 V at 5 mA
  await expect(results.getByRole('row', { name: /O‘tish/ })).toContainText('BE');
  await expect(results.getByRole('row', { name: /Qutblanish/ })).toContainText('To‘g‘ri');
  const uRow = results.getByRole('row', { name: /Diod U/ });
  const iRow = results.getByRole('row', { name: /Tok I/ });
  await expect(uRow).toContainText('V');
  await expect(iRow).toContainText('mA');
  const uText = await uRow.textContent();
  const iText = await iRow.textContent();
  const uNum = parseFloat((uText ?? '').match(/[\d.]+/)?.[0] ?? 'NaN');
  const uV = (uText ?? '').includes('mV') ? uNum / 1000 : uNum;
  const iMa = parseFloat((iText ?? '').match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(uV).toBeGreaterThan(0.55);
  expect(uV).toBeLessThan(0.85);
  expect(iMa).toBeGreaterThan(3);
  expect(iMa).toBeLessThan(7);

  await page.getByRole('button', { name: /O‘lchashni yozish/ }).click();
  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
  await expect(page.getByText('Talaba ismi')).toBeVisible();
  await expect(page.locator('.report-view table').last()).toContainText('BE');
  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();

  // reverse BE: B -> OUT, E -> IN
  await page.getByRole('button', { name: /Simlarni tozalash/ }).click();
  await connect(page, 'B', 'OUT');
  await connect(page, 'E', 'IN');
  await expect(results.getByRole('row', { name: /Qutblanish/ })).toContainText('Teskari');
  await expect(iRow).toContainText('nA');

  // KE blocks both ways: E -> IN, C -> OUT
  await page.getByRole('button', { name: /Simlarni tozalash/ }).click();
  await connect(page, 'E', 'IN');
  await connect(page, 'C', 'OUT');
  await expect(results.getByRole('row', { name: /Qutblanish/ })).toContainText('O‘tkazmaydi');
  await expect(page.getByText(/KE o‘tishi/)).toBeVisible();
});
