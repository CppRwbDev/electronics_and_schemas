import { expect, test } from '@playwright/test';

test('ce-amplifier: PDF fig.5 circuit, gain ~10 at Rv=10k / ~150 at Rv→0, report', async ({ page }) => {
  await page.goto('/#/lab/ce-amplifier');

  const results = page.locator('section.panel', { hasText: 'Natijalar' }).last();
  const kuRow = results.getByRole('row', { name: /Ku \(model\)/ });

  // default: Rv=10k -> Ku ≈ Rc/Re ≈ 10.5 (±5%), UBE≈0.57, UCE≈4.5
  await expect(kuRow).toBeVisible();
  const kuMin = parseFloat((await kuRow.textContent())?.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(kuMin).toBeGreaterThan(10.5 * 0.95);
  expect(kuMin).toBeLessThan(10.5 * 1.05);

  const readVolt = async (name: string) => {
    const text = (await results.getByRole('row', { name }).textContent()) ?? '';
    const num = parseFloat(text.match(/[\d.]+/)?.[0] ?? 'NaN');
    return text.includes('mV') ? num / 1000 : num;
  };
  const ube = await readVolt('U_BE');
  const uce = await readVolt('U_CE');
  expect(ube).toBeGreaterThan(0.5);
  expect(ube).toBeLessThan(0.65);
  expect(uce).toBeGreaterThan(4.0);
  expect(uce).toBeLessThan(5.0);

  // Rv→0 -> gain rises toward ~144 (±5%); large input then clips
  await page.getByLabel(/Rv/).fill('0');
  const kuMax = parseFloat((await kuRow.textContent())?.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(kuMax).toBeGreaterThan(144 * 0.95);
  expect(kuMax).toBeLessThan(144 * 1.05);
  expect(kuMax).toBeGreaterThan(kuMin * 5);

  await page.getByLabel('Kirish Ue,ss').fill('120');
  await expect(page.getByText(/clipping|buzilgan/)).toBeVisible();
  await page.getByLabel('Kirish Ue,ss').fill('40');

  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
  await expect(page.getByText('Talaba ismi')).toBeVisible();
  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();
});

test('ce-amplifier: bench stand art — PDF parts, live oscilloscope traces', async ({ page }) => {
  await page.goto('/#/lab/ce-amplifier');

  const stand = page.getByTestId('ce-schematic');
  await expect(stand).toBeVisible();
  // PDF fig.5 parts with real bodies and value labels
  for (const label of ['BD137', 'R1', '47 kΩ', 'R2 47k var', 'Rc 10k', 'Re 1k', 'Rv 10k var', 'C1', '47 µF', 'C2', '100 µF', 'Ce', '470 µF', '1 kHz']) {
    await expect(stand.getByText(label, { exact: false }).first()).toBeVisible();
  }
  // value-coded resistor bands are drawn
  const bands = await stand.locator('rect[fill]').count();
  expect(bands).toBeGreaterThan(10);

  // BD137 legs exit bottom in TO-126 order E,C,B left→right (same as bjt-junctions)
  const tr = page.getByTestId('ce-transistor');
  const pinX = async (letter: string) => (await tr.getByText(letter, { exact: true }).boundingBox())?.x ?? 0;
  expect(await pinX('E')).toBeLessThan(await pinX('C'));
  expect(await pinX('C')).toBeLessThan(await pinX('B'));

  // +9 V rail is a stub ending above the generator — it must not run to GND
  await expect(stand.locator('line[x1="110"][y2="215"]')).toHaveCount(1);
  // scope probes: CH1 from the input (base) node, CH2 from after C2
  await expect(stand.locator('path[d="M320 330 V50 H800 V110"]')).toHaveCount(1);
  await expect(stand.locator('circle[cx="800"][cy="110"]')).toHaveCount(1);
  await expect(stand.locator('circle[cx="772"][cy="290"]')).toHaveCount(1);

  // oscilloscope screen shows two model-driven traces
  const scope = page.getByTestId('ce-scope');
  await expect(scope.locator('polyline')).toHaveCount(2);
  const ch2 = scope.locator('polyline').nth(1);
  const ptsBefore = await ch2.getAttribute('points');

  // input amplitude change is reflected on the generator readout and CH2 trace
  await page.getByLabel('Kirish Ue,ss').fill('120');
  await expect(stand.getByText('120 mV')).toBeVisible();
  await expect.poll(async () => ch2.getAttribute('points')).not.toBe(ptsBefore);
});
