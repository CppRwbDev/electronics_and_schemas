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

const SI_PREFIX: Record<string, number> = { k: 1e3, M: 1e6, G: 1e9, m: 1e-3, 'µ': 1e-6, u: 1e-6, n: 1e-9, p: 1e-12 };

function parseSI(text: string): number {
  const m = text.trim().match(/^(-?[\d.]+)\s*(\S+)$/);
  if (!m) throw new Error(`bad SI value: ${text}`);
  const unit = m[2];
  const base = unit.endsWith('V') ? 'V' : unit.endsWith('A') ? 'A' : unit;
  const prefix = unit.slice(0, unit.length - base.length);
  return parseFloat(m[1]) * (SI_PREFIX[prefix] ?? 1);
}

test('galvanometer U and I readings are consistent across panels', async ({ page }) => {
  await openWheatstone(page);
  await page.getByLabel(/Noma/).selectOption('rx-b');
  await page.getByLabel(/O.zgaruvchan R/).fill('10');
  await page.getByLabel(/Kontakt holati/).fill('50');
  for (const [a, b] of WIRE_PAIRS) {
    await connect(page, a, b);
  }

  const galvPanel = page.locator('section.panel').filter({ has: page.getByRole('heading', { name: 'Galvanometr' }) });
  const tokPanel = page.locator('section.panel').filter({ has: page.getByRole('heading', { name: 'Toklar' }) });
  const cell = async (panel: typeof galvPanel, name: RegExp) =>
    (await panel.getByRole('row', { name }).locator('td').nth(1).innerText()).trim();

  const uText = await cell(galvPanel, /Galvanometr kuchlanishi/);
  const iGalv = await cell(galvPanel, /Galvanometr toki/);
  const iTok = await cell(tokPanel, /Galvanometr toki/);

  expect(iTok).toBe(iGalv);
  const u = parseSI(uText);
  const i = parseSI(iGalv);
  expect(Math.abs(u - i * 100)).toBeLessThan(Math.max(Math.abs(u) * 0.02, 1e-9));
});

test('results panel asks to measure instead of "not balanced" when bridge is balanced', async ({ page }) => {
  await openWheatstone(page);
  await page.getByLabel(/Noma/).selectOption('rx-b');
  await page.getByLabel(/O.zgaruvchan R/).fill('100');
  await page.getByLabel(/Kontakt holati/).fill('49.802');
  for (const [a, b] of WIRE_PAIRS) {
    await connect(page, a, b);
  }

  await expect(page.getByText('Balanslash va o‘lchash tugmasini bosing')).toBeVisible();
  await expect(page.getByText('Balansda emas')).toHaveCount(0);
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
