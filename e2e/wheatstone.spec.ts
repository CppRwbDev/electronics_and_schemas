import { expect, test, type Page } from '@playwright/test';
import { RX_OPTIONS, rxActualForOption } from '../src/labs/wheatstone/model';

const WIRE_PAIRS: Array<[string, string]> = [
  ['SP', 'WR'],
  ['SN', 'WL'],
  ['Rxa', 'WL'],
  ['Rxb', 'Ta'],
  ['Ra', 'Tb'],
  ['Rb', 'WR'],
  ['Ga', 'Tc'],
  ['Gb', 'WC'],
];

async function connect(page: Page, a: string, b: string) {
  await page.locator(`[data-testid="term-${a}"]`).click();
  await page.locator(`[data-testid="term-${b}"]`).click();
}

test('Wheatstone bridge balances and measures Rx ≈ 10 Ω', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ochish' }).first().click();
  await expect(page).toHaveURL(/#\/lab\/wheatstone/);

  await page.getByLabel(/Noma/).selectOption('rx-a');
  await page.getByLabel(/O.zgaruvchan R/).fill('5');

  const option = RX_OPTIONS.find((o) => o.id === 'rx-a');
  if (!option) throw new Error('rx-a missing');
  const actualRx = rxActualForOption(option);
  const ratio = actualRx / 5;
  const contactCm = (ratio / (1 + ratio)) * 100;
  await page.getByLabel(/Kontakt holati/).fill(contactCm.toFixed(3));

  for (const [a, b] of WIRE_PAIRS) {
    await connect(page, a, b);
  }

  await page.getByRole('button', { name: /Balanslash va o/ }).click();

  const measured = page.getByRole('row', { name: /lchangan Rx/ });
  await expect(measured).toBeVisible();
  await expect(measured).toContainText('10.1');
});
