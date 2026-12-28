import { expect, test, type Page } from '@playwright/test';
import { LED_MODELS, ledOperatingPoint } from '../src/labs/led/model';
import { PN_DIODE_MODELS, pnOperatingPoint, rectificationCoefficient } from '../src/labs/pn-diode/model';
import { formatAmpere } from '../src/core/format';

async function connect(page: Page, a: string, b: string) {
  await page.locator(`[data-testid="term-${a}"]`).click();
  await page.locator(`[data-testid="term-${b}"]`).click();
}

test('LED: forward wiring, measurement, reverse wiring and report', async ({ page }) => {
  await page.goto('/#/lab/led');
  await page.getByLabel('Manba U').fill('3');

  await connect(page, 'A', 'IN');
  await connect(page, 'K', 'OUT');

  const green = LED_MODELS[0];
  const op = ledOperatingPoint(green, 'forward', 3, 100);
  expect(op.connected).toBe(true);
  expect(op.current).toBeGreaterThan(0.005);
  expect(op.current).toBeLessThan(0.015);

  const results = page.locator('section.panel', { hasText: 'Natijalar' });
  await expect(results.getByRole('row', { name: /To‘g‘ri/ }).first()).toBeVisible();

  await page.getByRole('button', { name: /O‘lchashni yozish/ }).click();
  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();

  await expect(page.getByText('Talaba ismi')).toBeVisible();
  await expect(page.getByText('Sxema')).toBeVisible();
  await expect(page.getByText('Xulosa')).toBeVisible();

  const reportTable = page.locator('.report-view table').last();
  await expect(reportTable).toContainText('LED turi');
  await expect(reportTable).toContainText('Yashil');
  await expect(reportTable).toContainText(op.diodeVoltage.toFixed(3));
  await expect(reportTable).toContainText((op.current * 1000).toFixed(3));

  await page.getByLabel('Talaba ismi').fill('Ali Valiyev');
  await page.locator('.report-textarea').fill('LED VAX o‘rnatildi.');
  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();

  await page.getByRole('button', { name: /Simlarni tozalash/ }).click();
  await connect(page, 'A', 'OUT');
  await connect(page, 'K', 'IN');

  await expect(results.getByRole('row', { name: /Teskari/ }).first()).toBeVisible();
  await expect(page.getByText(/Teskari ulanish/)).toBeVisible();
  await expect(results.getByRole('row', { name: /Tok I/ })).toContainText('nA');
});

test('LED stand: glow follows current, IR stays dark, cables clear terminals', async ({ page }) => {
  await page.goto('/#/lab/led');
  await page.getByLabel('Manba U').fill('3');

  await expect(page.getByTestId('led-glow')).toHaveCount(0);

  await connect(page, 'A', 'IN');
  await connect(page, 'K', 'OUT');
  await expect(page.getByTestId('led-glow')).toBeVisible();

  await page.locator('aside select').selectOption('ir');
  await expect(page.getByTestId('led-glow')).toHaveCount(0);
  await expect(page.locator('svg.stand-svg-bench').getByText('IR', { exact: true })).toBeVisible();

  await page.getByLabel('Manba U').fill('6');
  await expect(page.getByTestId('led-overcurrent')).toBeVisible();
  await expect(page.getByText(/ekstrapolyatsiya/)).toBeVisible();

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
      { x0: 245, y0: 230, x1: 378, y1: 382 },
      { x0: 406, y0: 236, x1: 543, y1: 322 },
      { x0: 672, y0: 304, x1: 702, y1: 334 },
      { x0: 704, y0: 314, x1: 782, y1: 388 },
      { x0: 730, y0: 186, x1: 862, y1: 228 },
    ];
    const leads: Array<Array<[number, number]>> = [
      [[730, 414], [730, 418], [746, 418], [746, 432], [860, 432], [860, 260], [781, 260]],
      [[754, 396], [754, 410], [738, 410], [738, 417]],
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

test('pn-diode: forward/reverse measurement, R=U/I, K and report', async ({ page }) => {
  await page.goto('/#/lab/pn-diode');
  await page.getByLabel('Manba |U|').fill('5');
  await page.getByLabel('Reostat R').fill('1000');

  const si = PN_DIODE_MODELS[0];
  const fwd = pnOperatingPoint(si, 'forward', 5, 1000);
  const rev = pnOperatingPoint(si, 'reverse', 5, 1000);
  const k = rectificationCoefficient(si, 0.7);
  expect(fwd.current).toBeGreaterThan(0.001);
  expect(Math.abs(rev.current)).toBeLessThanOrEqual(si.diode.isA * 1.001);
  expect(k).toBeGreaterThan(100);

  await connect(page, 'A', 'IN');
  await connect(page, 'K', 'OUT');
  await page.getByRole('button', { name: /O‘lchashni yozish/ }).click();

  const results = page.locator('section.panel', { hasText: 'Natijalar' });
  await expect(results.getByRole('row', { name: /R=U\/I/ })).toBeVisible();
  await expect(results.getByRole('row', { name: /To‘g‘rilash K/ })).toContainText('e+');

  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
  const fwdTable = page
    .locator('.report-view section.panel', { has: page.getByRole('heading', { name: 'To‘g‘ri', exact: true }) })
    .locator('table');
  await expect(fwdTable).toContainText(Math.abs(fwd.diodeVoltage).toFixed(3));
  await expect(fwdTable).toContainText(formatAmpere(fwd.current));
  await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();

  await page.getByRole('button', { name: /Simlarni tozalash/ }).click();
  await connect(page, 'A', 'OUT');
  await connect(page, 'K', 'IN');
  await expect(results.getByRole('row', { name: /Teskari/ }).first()).toBeVisible();
  await expect(results.getByRole('row', { name: /Tok I/ })).toContainText('nA');

  await page.getByRole('button', { name: /O‘lchashni yozish/ }).click();
  await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
  const revTable = page
    .locator('.report-view section.panel', { has: page.getByRole('heading', { name: 'Teskari', exact: true }) })
    .locator('table');
  await expect(revTable).toContainText(Math.abs(rev.diodeVoltage).toFixed(3));
  await expect(revTable).toContainText('nA');
});

test('pn-diode stand: cables clear terminals, open circuit shows —, overcurrent badge', async ({ page }) => {
  await page.goto('/#/lab/pn-diode');

  const results = page.locator('section.panel', { hasText: 'Natijalar' });
  await expect(results.getByRole('row', { name: /Diod U/ })).toContainText('—');
  await expect(results.getByRole('row', { name: /Tok I/ })).toContainText('—');

  await page.getByLabel('Manba |U|').fill('5');
  await page.getByLabel('Reostat R').fill('1000');
  await connect(page, 'A', 'IN');
  await connect(page, 'K', 'OUT');

  await page.getByLabel('Manba |U|').fill('20');
  await page.getByLabel('Reostat R').fill('1');
  await expect(page.getByTestId('pn-overcurrent')).toBeVisible();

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
      { x0: 245, y0: 212, x1: 378, y1: 368 },
      { x0: 384, y0: 212, x1: 556, y1: 326 },
      { x0: 656, y0: 312, x1: 690, y1: 348 },
      { x0: 696, y0: 296, x1: 736, y1: 384 },
      { x0: 728, y0: 330, x1: 760, y1: 362 },
    ];
    const leads: Array<Array<[number, number]>> = [
      [[789, 256], [815, 256], [815, 292], [712, 292], [712, 304]],
      [[786, 421], [815, 421], [815, 380], [718, 380], [718, 374]],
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
