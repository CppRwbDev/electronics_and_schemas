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

test('vacuum stand: glass tube, beam follows current, cables clear terminals', async ({ page }) => {
  await page.goto('/#/lab/vacuum-diode');

  const results = page.locator('section.panel', { hasText: 'Natijalar' });
  await expect(results.getByRole('row', { name: /Ua/ })).toContainText('—');
  await expect(results.getByRole('row', { name: /Ia/ })).toContainText('—');
  await expect(page.getByTestId('vac-beam')).toHaveCount(0);
  await expect(page.getByTestId('vac-heater-glow')).toBeVisible();

  await page.getByLabel('Qizdirish U').selectOption('6');
  await page.getByLabel('Anod U').fill('60');
  await connect(page, 'A', 'IN');
  await connect(page, 'K', 'OUT');
  await expect(page.getByTestId('vac-beam')).toBeVisible();

  const violations = await page.evaluate(() => {
    const svg = document.querySelector('svg.stand-svg-bench');
    if (!svg) return ['stand svg missing'];
    const terms = [...svg.querySelectorAll('g.socket')].map((g) => {
      const c = g.querySelector<SVGCircleElement>('[data-testid^="term-"]');
      const txt = g.querySelector('text.terminal-label');
      return {
        id: c!.dataset.testid!.slice(5),
        x: parseFloat(c!.getAttribute('cx')!),
        y: parseFloat(c!.getAttribute('cy')!),
        label: txt?.textContent ?? '',
      };
    });
    const rects = [
      { x0: 245, y0: 168, x1: 378, y1: 320 },
      { x0: 554, y0: 226, x1: 702, y1: 392 },
    ];
    const leads: Array<Array<[number, number]>> = [
      [[750, 205], [770, 205], [770, 290], [668, 290]],
      [[750, 445], [770, 445], [770, 400], [670, 400]],
    ];
    const segDist = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy;
      const tt = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
      return Math.hypot(px - (ax + dx * tt), py - (ay + dy * tt));
    };
    const bad: string[] = [];
    for (const path of svg.querySelectorAll<SVGPathElement>('path.wire-sheath')) {
      const nums = (path.getAttribute('d') ?? '').match(/-?[\d.]+/g)?.map(Number) ?? [];
      const [x1, y1, , , x2, y2] = nums;
      const wireTag = `${x1.toFixed(0)},${y1.toFixed(0)}->${x2.toFixed(0)},${y2.toFixed(0)}`;
      const endIds = new Set(
        terms
          .filter((t) => (Math.abs(t.x - x1) < 0.6 && Math.abs(t.y - y1) < 0.6) || (Math.abs(t.x - x2) < 0.6 && Math.abs(t.y - y2) < 0.6))
          .map((t) => t.id),
      );
      const ownRects = terms
        .filter((t) => !endIds.has(t.id))
        .map((t) => {
          const half = t.label.length * 4.5 + 5;
          return { x0: t.x - half, y0: t.y - 32, x1: t.x + half, y1: t.y - 11 };
        });
      const allRects = [...rects, ...ownRects];
      const maxY = Math.max(y1, y2) + 20;
      const length = path.getTotalLength();
      for (let s = 0; s <= length; s += 3) {
        const pt = path.getPointAtLength(s);
        if (pt.y > maxY) {
          bad.push('cable dips below terminal');
          break;
        }
        for (const t of terms) {
          if (!endIds.has(t.id) && Math.hypot(pt.x - t.x, pt.y - t.y) < 17) {
            bad.push(`cable near terminal ${t.id} ${wireTag}`);
            break;
          }
        }
        for (const r of allRects) {
          if (pt.x > r.x0 && pt.x < r.x1 && pt.y > r.y0 && pt.y < r.y1) {
            bad.push(`cable over label ${wireTag} @${pt.x.toFixed(0)},${pt.y.toFixed(0)} rect=${r.x0.toFixed(0)},${r.y0.toFixed(0)},${r.x1.toFixed(0)},${r.y1.toFixed(0)}`);
            break;
          }
        }
        for (const lead of leads) {
          for (let i = 0; i + 1 < lead.length; i += 1) {
            const [ax, ay] = lead[i];
            const [bx, by] = lead[i + 1];
            if (segDist(pt.x, pt.y, ax, ay, bx, by) < 4) {
              bad.push(`cable over internal lead ${wireTag} @${pt.x.toFixed(0)},${pt.y.toFixed(0)}`);
              break;
            }
          }
        }
      }
    }
    return bad.slice(0, 10);
  });
  expect(violations).toEqual([]);
});
