import { expect, test } from '@playwright/test';

test('bjt-characteristics: CE + CC families, beta≈30, report', async ({ page }) => {
  await page.goto('/#/lab/bjt-characteristics');

  await expect(page.getByText('Model taxminiy')).toBeVisible();
  const live = page.locator('section.panel').filter({ hasText: 'β = Ic/Ib' });

  // CE input mode: Ib=f(Ube) at Uce=4 V
  await page.getByLabel('UbemV').fill('300');
  const ibText = (await live.getByRole('row', { name: 'I_B' }).textContent()) ?? '';
  const icText = (await live.getByRole('row', { name: 'I_C' }).textContent()) ?? '';
  const ibUa = parseFloat(ibText.match(/[\d.]+/)?.[0] ?? 'NaN');
  const icMa = parseFloat(icText.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(ibUa).toBeGreaterThan(20);
  expect(ibUa).toBeLessThan(500);
  expect(icMa).toBeGreaterThan(1);
  const beta = parseFloat(((await live.getByRole('row', { name: /β/ }).textContent()) ?? '').match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(beta).toBeGreaterThan(20);
  expect(beta).toBeLessThan(45);

  // CE output mode
  await page.getByRole('button', { name: 'O‘lchash' }).click();
  await page.getByLabel('Rejim').selectOption('ceOutput');
  await page.getByRole('button', { name: '150 µA' }).click();
  await page.getByLabel('UceV').fill('8');
  await page.getByRole('button', { name: 'O‘lchash' }).click();
  const icOutMa = parseFloat(((await live.getByRole('row', { name: 'I_C' }).textContent()) ?? '').match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(icOutMa).toBeGreaterThan(3);
  expect(icOutMa).toBeLessThan(10);

  // CC input mode: Ib=f(Ubk), default Uek=4 V, Ubk≈3.68 V -> ube≈0.32
  const parseAmp = (text: string) => {
    const num = parseFloat(text.match(/[\d.]+/)?.[0] ?? 'NaN');
    if (text.includes('µA')) return num / 1e6;
    if (text.includes('mA')) return num / 1e3;
    return num;
  };
  await page.getByLabel('Rejim').selectOption('ccInput');
  const ccIbA = parseAmp((await live.getByRole('row', { name: 'I_B' }).textContent()) ?? '');
  expect(ccIbA).toBeGreaterThan(50e-6);
  expect(ccIbA).toBeLessThan(2e-3);
  await page.getByLabel('UbkmV').fill('3620'); // ube=0.38 -> Ib grows
  const ccIb2A = parseAmp((await live.getByRole('row', { name: 'I_B' }).textContent()) ?? '');
  expect(ccIb2A).toBeGreaterThan(ccIbA * 3);
  await page.getByRole('button', { name: 'O‘lchash' }).click();

  // CC output mode: Ie=f(Uek), Ib=150 µA -> Ie≈5 mA
  await page.getByLabel('Rejim').selectOption('ccOutput');
  await page.getByRole('button', { name: '150 µA' }).click();
  await page.getByLabel('UekV').fill('6');
  const ieText = (await live.getByRole('row', { name: 'I_E' }).textContent()) ?? '';
  const ieMa = parseFloat(ieText.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(ieMa).toBeGreaterThan(3);
  expect(ieMa).toBeLessThan(9);
  await page.getByRole('button', { name: 'O‘lchash' }).click();

  // measured points render as dots, no NaN ticks on empty/partial axes
  await expect(page.locator('.line-chart')).not.toContainText('NaN');
  await expect(page.locator('.line-chart circle').first()).toBeVisible();

  await expect(page.locator('.line-chart')).toBeVisible();

  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
  await expect(page.getByText('Talaba ismi')).toBeVisible();
  // report shows all four measurement tables
  await expect(page.getByText('UK kirish xarakteristikasi')).toBeVisible();
  await expect(page.getByText('UK chiqish xarakteristikasi')).toBeVisible();
  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();
});

test('bjt-characteristics stand: MP42 can, live instruments, UE/UK wiring', async ({ page }) => {
  await page.goto('/#/lab/bjt-characteristics');
  const stand = page.getByTestId('bjtc-schematic');
  await expect(stand.getByText('MP42')).toBeVisible();
  await expect(stand.getByText('p-n-p')).toBeVisible();
  for (const pin of ['E', 'B', 'C']) {
    await expect(stand.getByText(pin, { exact: true })).toBeVisible();
  }

  // CE input mode: U_BE LCD in mV, Ib meter live
  await expect(stand.getByText('U_BE')).toBeVisible();
  await expect(stand.getByText('U_CE')).toBeVisible();
  await expect(stand.getByTestId('bjtc-meter-ib')).not.toHaveText('—');
  await expect(stand.locator('path[d="M590 412 V535"]')).toHaveCount(1); // emitter -> bottom rail
  // I_C meter left post wired in series to the output source (UE)
  await expect(stand.locator('path[d="M670 338 H630 V260 H890 V320"]')).toHaveCount(1);
  // UE: only the bottom (0 V) rail is drawn — no dangling top rail
  await expect(stand.locator('line[x1="40"][y1="115"]')).toHaveCount(0);
  await expect(stand.locator('line[x1="60"][y1="535"]')).toHaveCount(1);

  // CC input mode: collector -> top rail, U_BK/U_EK readouts
  await page.getByLabel('Rejim').selectOption('ccInput');
  await expect(stand.locator('path[d="M590 412 V535"]')).toHaveCount(0);
  await expect(stand.locator('path[d="M650 412 V115"]')).toHaveCount(1); // collector -> top rail
  // I_C/I_E meter left post wired in series to the output source (UK)
  await expect(stand.locator('path[d="M890 320 V260 H630 V338 H670"]')).toHaveCount(1);
  // UK: only the top (collector) rail is drawn
  await expect(stand.locator('line[x1="40"][y1="115"]')).toHaveCount(1);
  await expect(stand.locator('line[x1="60"][y1="535"]')).toHaveCount(0);
  await expect(stand.getByText('U_BK')).toBeVisible();
  await expect(stand.getByText('U_EK')).toBeVisible();
  const lcdTexts = stand.locator('.art-lcd-text');
  await expect(lcdTexts.nth(2)).toContainText('V'); // Ubk ~3.68 V
  await page.getByLabel('UbkmV').fill('3620');
  await expect(lcdTexts.nth(2)).toContainText('3.62');

  // CC output mode: Ie meter caption
  await page.getByLabel('Rejim').selectOption('ccOutput');
  await expect(stand.getByText('I_E', { exact: true })).toBeVisible();
  await expect(stand.getByTestId('bjtc-meter-io')).not.toHaveText('—');
});
