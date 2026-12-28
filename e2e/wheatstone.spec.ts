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

async function openWheatstone(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ochish' }).first().click();
  await expect(page).toHaveURL(/#\/lab\/wheatstone/);
}

async function balanceAndMeasure(page: Page, rxId: string, rOhm: number) {
  await page.getByLabel(/Noma/).selectOption(rxId);
  await page.getByLabel(/O.zgaruvchan R/).fill(String(rOhm));

  const option = RX_OPTIONS.find((o) => o.id === rxId);
  if (!option) throw new Error(`${rxId} missing`);
  const actualRx = rxActualForOption(option);
  const ratio = actualRx / rOhm;
  const contactCm = (ratio / (1 + ratio)) * 100;
  await page.getByLabel(/Kontakt holati/).fill(contactCm.toFixed(3));

  for (const [a, b] of WIRE_PAIRS) {
    await connect(page, a, b);
  }

  await page.getByRole('button', { name: /Balanslash va o/ }).click();
}

test('galvanometer readout shows — until the bridge is wired, then µA', async ({ page }) => {
  await openWheatstone(page);
  const readout = page.getByTestId('meter-readout');
  await expect(readout).toHaveText('—');

  for (const [a, b] of WIRE_PAIRS) {
    await connect(page, a, b);
  }
  await expect(readout).toContainText('µA');
});

test('Rx=A, R=5 Ω balances and measures ≈10 Ω', async ({ page }) => {
  await openWheatstone(page);
  await balanceAndMeasure(page, 'rx-a', 5);

  const measured = page.getByRole('row', { name: /lchangan Rx/ });
  await expect(measured).toBeVisible();
  await expect(measured).toContainText('10.1');
});

test('Rx=B, R=100 Ω balances and measures ≈99.2 Ω', async ({ page }) => {
  await openWheatstone(page);
  await balanceAndMeasure(page, 'rx-b', 100);

  const measured = page.getByRole('row', { name: /lchangan Rx/ });
  await expect(measured).toBeVisible();
  await expect(measured).toContainText('99.19');
});
