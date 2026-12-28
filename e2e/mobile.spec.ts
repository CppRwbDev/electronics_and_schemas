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

  test(`${id} enlarged socket hit areas do not overlap at 390/360px`, async ({ page }) => {
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/#/lab/${id}`);
      await page.waitForSelector('.lab-body, .report-view', { timeout: 10_000 });
      const overlaps = await page.evaluate(() => {
        const hits = [...document.querySelectorAll('.socket-hit')].map((e) => e.getBoundingClientRect());
        const bad: string[] = [];
        for (let i = 0; i < hits.length; i++) {
          for (let j = i + 1; j < hits.length; j++) {
            const a = hits[i];
            const b = hits[j];
            const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (ox > 2 && oy > 2) bad.push(`${i}x${j}:${Math.round(ox)}x${Math.round(oy)}`);
          }
        }
        return bad;
      });
      expect(overlaps, `${id} @${width}px`).toEqual([]);
    }
  });
}
