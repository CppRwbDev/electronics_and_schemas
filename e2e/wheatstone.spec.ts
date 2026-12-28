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

test('cables stay smooth and clear of other terminals and ruler labels', async ({ page }) => {
  await openWheatstone(page);
  for (const [a, b] of WIRE_PAIRS) {
    await connect(page, a, b);
  }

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
    const rects = [];
    for (let i = 0; i <= 10; i += 1) {
      const tx = 260 + i * 48;
      rects.push({ x0: tx - 17, y0: 512, x1: tx + 17, y1: 542 });
    }
    rects.push({ x0: 440, y0: 530, x1: 560, y1: 564 });
    const leads: Array<Array<[number, number]>> = [[[566, 300], [660, 300]]];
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
      const wireTag = `(${x1},${y1})->(${x2},${y2})`;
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
          bad.push(`cable dips below terminal (y=${pt.y.toFixed(0)})`);
          break;
        }
        for (const t of terms) {
          if (!endIds.has(t.id) && Math.hypot(pt.x - t.x, pt.y - t.y) < 17) {
            bad.push(`cable near terminal ${t.id}`);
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
              bad.push(`cable over internal lug ${wireTag} @${pt.x.toFixed(0)},${pt.y.toFixed(0)}`);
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

test('task checklist auto-marks completed PDF steps', async ({ page }) => {
  await openWheatstone(page);
  const steps = page.locator('section.panel').filter({ hasText: 'Topshiriqlar' });
  await expect(steps).toBeVisible();
  await expect(steps.getByText('Usul 1')).toBeVisible();
  await expect(steps.getByText('Usul 2')).toBeVisible();

  // nothing done yet: wiring step is the first to complete
  await expect(page.getByTestId('ws-step-wire')).not.toHaveClass(/step-done/);
  for (const [a, b] of WIRE_PAIRS) {
    await connect(page, a, b);
  }
  await expect(page.getByTestId('ws-step-wire')).toHaveClass(/step-done/);
  // R untouched yet -> rhalf stays pending even though a default R exists;
  // step checks must not leak the hidden actual Rx, so "R entered" is the
  // only thing this step verifies.
  await expect(page.getByTestId('ws-step-rhalf')).not.toHaveClass(/step-done/);
  // U=1 V is the default -> volt step already done.
  // Move away from balance (contact 30 cm) so slide/write stay pending.
  // '100.0' (not '100') so the input event actually fires — the field
  // already shows the default 100 and an unchanged fill is a no-op.
  await page.getByLabel(/O.zgaruvchan R/).fill('100.0');
  await page.getByLabel(/Kontakt holati/).fill('30');
  await expect(page.getByTestId('ws-step-volt')).toHaveClass(/step-done/);
  await expect(page.getByTestId('ws-step-rhalf')).toHaveClass(/step-done/);
  await expect(page.getByTestId('ws-step-slide')).not.toHaveClass(/step-done/);
  await expect(page.getByTestId('ws-step-write')).not.toHaveClass(/step-done/);

  // balance + record for rx-b
  await page.getByLabel(/Kontakt holati/).fill('49.802');
  await page.getByRole('button', { name: /Balanslash va o/ }).click();
  await expect(page.getByTestId('ws-step-slide')).toHaveClass(/step-done/);
  await expect(page.getByTestId('ws-step-write')).toHaveClass(/step-done/);
  await expect(page.getByTestId('ws-step-repeat')).not.toHaveClass(/step-done/);

  // second Rx variant -> repeat step completes in both method groups
  // (clear wires first: re-clicking an existing pair would leave a stale
  // selected terminal and create a bogus wire)
  await page.getByRole('button', { name: /Simlarni tozalash/ }).click();
  await balanceAndMeasure(page, 'rx-a', 5);
  await expect(page.getByTestId('ws-step-repeat')).toHaveClass(/step-done/);
  await expect(page.getByTestId('ws-step2-repeat')).toHaveClass(/step-done/);
});
