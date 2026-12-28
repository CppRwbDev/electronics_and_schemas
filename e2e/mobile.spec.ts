import { expect, test } from '@playwright/test';

const LABS = ['wheatstone', 'vacuum-diode', 'pn-diode', 'led', 'bjt-junctions', 'logic-gates', 'lc-oscillation', 'ce-amplifier', 'bjt-characteristics'];

test.use({ viewport: { width: 390, height: 844 } });

for (const id of LABS) {
  test(`${id} fits 390px without page-level horizontal scroll`, async ({ page }) => {
    await page.goto(`/#/lab/${id}`);
    await page.waitForSelector('.lab-body, .report-view', { timeout: 10_000 });
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(391);
  });
}
