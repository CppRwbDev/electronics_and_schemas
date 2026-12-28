import { expect, test, type Page } from '@playwright/test';

async function connect(page: Page, a: string, b: string) {
  await page.locator(`[data-testid="term-${a}"]`).click();
  await page.locator(`[data-testid="term-${b}"]`).click();
}

test('vacuum diode: PDF operating point, saturation region and report', async ({ page }) => {
  await page.goto('/#/lab/vacuum-diode');
  await page.getByLabel('Qizdirish U').selectOption('6');
  await page.getByLabel('Anod U').fill('20');

  await connect(page, 'A', 'IN');
  await connect(page, 'K', 'OUT');

  const results = page.locator('section.panel', { hasText: 'Natijalar' });
  // PDF table: U_heat=6.0 V, Ua=20 V -> Ia = 0.40 mA (space-charge region)
  await expect(results.getByRole('row', { name: /Ia/ })).toContainText('µA');
  await expect(results.getByRole('row', { name: /Soha/ })).toContainText('Hajmiy zaryad');

  await page.getByRole('button', { name: /O‘lchashni yozish/ }).click();
  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();

  await expect(page.getByText('Talaba ismi')).toBeVisible();
  const reportTable = page.locator('.report-view table').last();
  await expect(reportTable).toContainText('6.0');
  await expect(reportTable).toContainText('20.0');
  // PDF value 0.40 mA; model must land within 10%
  const cell = reportTable.locator('td').nth(3);
  const text = await cell.textContent();
  const ma = Number(text);
  expect(ma).toBeGreaterThan(0.36);
  expect(ma).toBeLessThan(0.44);

  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();
  await page.getByRole('button', { name: /Simlarni tozalash/ }).click();
  await connect(page, 'A', 'OUT');
  await connect(page, 'K', 'IN');
  await expect(results.getByRole('row', { name: /Teskari/ }).first()).toBeVisible();
  await expect(results.getByRole('row', { name: /Ia/ })).toContainText('nA');
});
