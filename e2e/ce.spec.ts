import { expect, test } from '@playwright/test';

test('ce-amplifier: operating point, gain ~10 without / ~145 with bypass cap, report', async ({ page }) => {
  await page.goto('/#/lab/ce-amplifier');

  const results = page.locator('section.panel', { hasText: 'Natijalar' }).last();
  const kuRow = results.getByRole('row', { name: /Ku \(model\)/ });

  // default: bypass cap ON -> gain ~145, UBE~0.57, UCE~4.5
  await expect(kuRow).toBeVisible();
  const kuOn = parseFloat((await kuRow.textContent())?.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(kuOn).toBeGreaterThan(120);
  expect(kuOn).toBeLessThan(175);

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

  // clipping warning at large input (gain ~145 -> 120 mV pp exceeds headroom)
  await page.getByLabel('Kirish Ue,ss').fill('120');
  await expect(page.getByText(/clipping|buzilgan/)).toBeVisible();
  await page.getByLabel('Kirish Ue,ss').fill('40');

  // bypass cap OFF -> gain drops to ~10
  await page.getByLabel('Ce bypass kondensatori').uncheck();
  const kuOff = parseFloat((await kuRow.textContent())?.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(kuOff).toBeGreaterThan(7);
  expect(kuOff).toBeLessThan(15);
  expect(kuOff).toBeLessThan(kuOn / 5);

  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
  await expect(page.getByText('Talaba ismi')).toBeVisible();
  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();
});
