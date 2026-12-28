import { expect, test } from '@playwright/test';

test('lc-oscillation: damped trace, measured period ~0.82 s vs theory 0.89 s, report', async ({ page }) => {
  await page.goto('/#/lab/lc-oscillation');
  await page.getByLabel('Simulyatsiya tezligi').selectOption('30');
  await page.getByRole('button', { name: 'Kondensatorni zaryadlash' }).click();
  await page.getByRole('button', { name: 'Konturga ulash' }).click();

  // auto peak analysis is available once the trace is computed
  const results = page.locator('section.panel', { hasText: 'Natijalar' }).last();
  const avgRow = results.getByRole('row', { name: /O‘rtacha Δt/ });
  const theoryRow = results.getByRole('row', { name: /Nazariy T/ });
  // wait until the simulation has produced a numeric average (row shows '—' before)
  await expect(avgRow).toContainText(/\d+\.\d{3}/);
  await expect(theoryRow).toContainText(/\d+\.\d{3}/);
  const avgText = await avgRow.textContent();
  const theoryText = await theoryRow.textContent();
  const avg = parseFloat(avgText?.match(/[\d.]+/)?.[0] ?? 'NaN');
  const theory = parseFloat(theoryText?.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(avg).toBeGreaterThan(0.79);
  expect(avg).toBeLessThan(0.86);
  expect(theory).toBeGreaterThan(0.87);
  expect(theory).toBeLessThan(0.91);

  // several measured periods listed
  const periodsTable = page.locator('section.panel', { hasText: 'Davrlar Δt' }).last().locator('table');
  await expect(periodsTable.locator('tbody tr').first()).toBeVisible();

  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
  await expect(page.getByText('Talaba ismi')).toBeVisible();
  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();
});

test('lc stand: scope draws live trace, u_C readout follows model', async ({ page }) => {
  await page.goto('/#/lab/lc-oscillation');
  const readout = page.getByTestId('lc-uc-readout');

  // idle: nothing measured -> dash
  await expect(readout).toHaveText('—');

  // charged: capacitor at source voltage
  await page.getByRole('button', { name: 'Kondensatorni zaryadlash' }).click();
  await expect(readout).toContainText('3.00 V');

  // discharge: live trace + moving dot, readout oscillates with model values
  await page.getByLabel('Simulyatsiya tezligi').selectOption('30');
  await page.getByRole('button', { name: 'Konturga ulash' }).click();
  await expect(page.getByTestId('lc-scope-dot')).toBeVisible();
  await page.waitForTimeout(700);
  await expect(readout).toHaveText(/[+-]\d+\.\d\d V/);
  const pts = await page.getByTestId('lc-scope-trace').getAttribute('points');
  expect((pts ?? '').split(' ').length).toBeGreaterThan(2);
});
