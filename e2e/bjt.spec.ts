import { expect, test, type Page } from '@playwright/test';

async function connect(page: Page, a: string, b: string) {
  await page.locator(`[data-testid="term-${a}"]`).click();
  await page.locator(`[data-testid="term-${b}"]`).click();
}

test('bjt junctions: BE forward ~0.7 V/5 mA, reverse ~0, KE blocks, report', async ({ page }) => {
  await page.goto('/#/lab/bjt-junctions');
  await page.getByLabel('Tranzistor').selectOption('bd137');
  await page.getByLabel('Manba U').fill('1.2');
  await page.getByLabel('Reostat R').fill('100');

  // NPN BD137, BE forward: B -> IN(+), E -> OUT(-)
  await connect(page, 'B', 'IN');
  await connect(page, 'E', 'OUT');

  const results = page.locator('section.panel', { hasText: 'Natijalar' });
  // PDF tables 1-2: forward junction ~0.7 V at 5 mA
  await expect(results.getByRole('row', { name: /O‘tish/ })).toContainText('BE');
  await expect(results.getByRole('row', { name: /Qutblanish/ })).toContainText('To‘g‘ri');
  const uRow = results.getByRole('row', { name: /Diod U/ });
  const iRow = results.getByRole('row', { name: /Tok I/ });
  await expect(uRow).toContainText('V');
  await expect(iRow).toContainText('mA');
  const uText = await uRow.textContent();
  const iText = await iRow.textContent();
  const uNum = parseFloat((uText ?? '').match(/[\d.]+/)?.[0] ?? 'NaN');
  const uV = (uText ?? '').includes('mV') ? uNum / 1000 : uNum;
  const iMa = parseFloat((iText ?? '').match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(uV).toBeGreaterThan(0.55);
  expect(uV).toBeLessThan(0.85);
  expect(iMa).toBeGreaterThan(3);
  expect(iMa).toBeLessThan(7);

  await page.getByRole('button', { name: /O‘lchashni yozish/ }).click();
  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
  await expect(page.getByText('Talaba ismi')).toBeVisible();
  await expect(page.locator('.report-view table').last()).toContainText('BE');
  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();

  // reverse BE: B -> OUT, E -> IN
  await page.getByRole('button', { name: /Simlarni tozalash/ }).click();
  await connect(page, 'B', 'OUT');
  await connect(page, 'E', 'IN');
  await expect(results.getByRole('row', { name: /Qutblanish/ })).toContainText('Teskari');
  await expect(iRow).toContainText('nA');

  // KE blocks both ways: E -> IN, C -> OUT
  await page.getByRole('button', { name: /Simlarni tozalash/ }).click();
  await connect(page, 'E', 'IN');
  await connect(page, 'C', 'OUT');
  await expect(results.getByRole('row', { name: /Qutblanish/ })).toContainText('O‘tkazmaydi');
  await expect(page.getByText(/KE o‘tishi/)).toBeVisible();
});

test('bjt stand: package pins labeled, open shows —, cables clear leads', async ({ page }) => {
  await page.goto('/#/lab/bjt-junctions');

  const results = page.locator('section.panel', { hasText: 'Natijalar' });
  await expect(results.getByRole('row', { name: /Diod U/ })).toContainText('—');
  await expect(results.getByRole('row', { name: /Tok I/ })).toContainText('—');
  await expect(page.getByTestId('bjt-glow')).toHaveCount(0);

  await page.getByLabel('Manba U').fill('1.2');
  await page.getByLabel('Reostat R').fill('100');
  await connect(page, 'B', 'IN');
  await connect(page, 'E', 'OUT');
  await expect(page.getByTestId('bjt-glow')).toBeVisible();
  await expect(page.locator('svg.stand-svg-bench').getByText('BD137', { exact: true })).toBeVisible();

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
      { x0: 245, y0: 203, x1: 378, y1: 356 },
      { x0: 306, y0: 208, x1: 476, y1: 330 },
      { x0: 845, y0: 298, x1: 966, y1: 412 },
      { x0: 772, y0: 394, x1: 948, y1: 478 },
    ];
    const leads: Array<Array<[number, number]>> = [
      [[880, 398], [880, 410], [800, 410], [800, 250], [769, 250]],
      [[910, 398], [910, 425], [785, 425], [785, 360], [769, 360]],
      [[940, 398], [940, 440], [769, 440], [769, 470]],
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
      const nums = (path.getAttribute('d') ?? '').match(/-?\d[\d.]*/g)?.map(Number) ?? [];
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
