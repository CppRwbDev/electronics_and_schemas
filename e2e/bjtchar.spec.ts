import { expect, test } from '@playwright/test';

test('bjt-characteristics: CE + CC families, beta≈30, report', async ({ page }) => {
  await page.goto('/#/lab/bjt-characteristics');

  await expect(page.getByText('Model taxminiy')).toBeVisible();
  const live = page.locator('section.panel').filter({ hasText: 'I_B' });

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

  // CE input mode: measured point renders as a dot on the chart
  await page.getByRole('button', { name: 'O‘lchash' }).click();
  await expect(page.locator('.line-chart circle').first()).toBeVisible();
  await page.getByLabel('Rejim').selectOption('ceOutput');
  await page.getByRole('button', { name: '150 µA' }).click();
  await page.getByLabel('UceV').fill('8');
  await page.getByRole('button', { name: 'O‘lchash' }).click();
  await expect(page.locator('.line-chart circle').first()).toBeVisible();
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
  // UK input table shows the U_BK row
  await expect(live.getByRole('row', { name: /U_BK/ })).toBeVisible();
  const ccIbA = parseAmp((await live.getByRole('row', { name: 'I_B' }).textContent()) ?? '');
  expect(ccIbA).toBeGreaterThan(50e-6);
  expect(ccIbA).toBeLessThan(2e-3);
  await page.getByLabel('UbkmV').fill('3620'); // ube=0.38 -> Ib grows
  const ccIb2A = parseAmp((await live.getByRole('row', { name: 'I_B' }).textContent()) ?? '');
  expect(ccIb2A).toBeGreaterThan(ccIbA * 3);
  // UK modes label beta as Ie/Ib - 1
  await expect(live.getByRole('row', { name: /β = Ie\/Ib − 1/ })).toBeVisible();
  await page.getByRole('button', { name: 'O‘lchash' }).click();
  await expect(page.locator('.line-chart circle').first()).toBeVisible();

  // CC output mode: Ie=f(Uek), Ib=150 µA -> Ie≈5 mA
  await page.getByLabel('Rejim').selectOption('ccOutput');
  await page.getByRole('button', { name: '150 µA' }).click();
  await page.getByLabel('UekV').fill('6');
  const ieText = (await live.getByRole('row', { name: 'I_E' }).textContent()) ?? '';
  const ieMa = parseFloat(ieText.match(/[\d.]+/)?.[0] ?? 'NaN');
  expect(ieMa).toBeGreaterThan(3);
  expect(ieMa).toBeLessThan(9);
  await page.getByRole('button', { name: 'O‘lchash' }).click();
  await expect(page.locator('.line-chart circle').first()).toBeVisible();

  // measured points render as dots INSIDE the visible plot area (not just in the DOM),
  // no NaN ticks on empty/partial axes
  await expect(page.locator('.line-chart')).not.toContainText('NaN');
  const dotsInPlot = await page.evaluate(() => {
    const svg = document.querySelector('.line-chart');
    if (!svg) return { ok: false, why: 'no chart' };
    const circles = [...svg.querySelectorAll<SVGCircleElement>('circle')];
    if (circles.length === 0) return { ok: false, why: 'no dots', n: 0 };
    // plot area: margin left 56/right 16/top 16/bottom 44 of a 520x260 viewBox
    const inside = circles.every((c) => {
      const cx = parseFloat(c.getAttribute('cx')!);
      const cy = parseFloat(c.getAttribute('cy')!);
      return cx >= 56 && cx <= 504 && cy >= 16 && cy <= 216 && Number.isFinite(cx) && Number.isFinite(cy);
    });
    return { ok: inside, n: circles.length };
  });
  expect(dotsInPlot.ok, JSON.stringify(dotsInPlot)).toBe(true);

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
  // I_C meter in series: C pin -> meter -> Uce source "−" (UE)
  await expect(stand.locator('path[d="M650 412 V458 H700"]')).toHaveCount(1);
  await expect(stand.locator('path[d="M820 458 H878 Q888 448 898 458 H985 V312 H890 V320"]')).toHaveCount(1);
  // UE: only the bottom (0 V) rail is drawn — no dangling top rail
  await expect(stand.locator('line[x1="40"][y1="115"]')).toHaveCount(0);
  await expect(stand.locator('line[x1="60"][y1="535"]')).toHaveCount(1);

  const wiringCheck = () =>
    page.evaluate(() => {
      const svg = document.querySelector('[data-testid="bjtc-schematic"]');
      if (!svg) return ['schematic missing'];
      const paths = [...svg.querySelectorAll<SVGPathElement>('path')].filter(
        (p) => !p.closest('[data-testid="bjtc-can"]'),
      );
      const can = { x0: 580, y0: 244, x1: 664, y1: 352 }; // MP42 can body + top hat
      const posts = [
        [110, 320], [110, 416], // source 1 top/bottom
        [890, 320], [890, 416], // source 2 top/bottom
        [210, 338], [330, 338], // I_B meter posts
        [700, 458], [820, 458], // I_C/I_E meter posts
      ];
      const bad: string[] = [];
      const samples: Array<[number, number]> = [];
      for (const p of paths) {
        const L = p.getTotalLength();
        for (let s = 0; s <= L; s += 3) {
          const pt = p.getPointAtLength(s);
          samples.push([pt.x, pt.y]);
          if (pt.x > can.x0 && pt.x < can.x1 && pt.y > can.y0 && pt.y < can.y1) {
            bad.push(`wire through can @${pt.x.toFixed(0)},${pt.y.toFixed(0)}`);
            break;
          }
        }
      }
      for (const [px, py] of posts) {
        const hit = samples.some(([x, y]) => Math.hypot(x - px, y - py) < 7);
        if (!hit) bad.push(`post ${px},${py} unconnected`);
      }
      return bad.slice(0, 10);
    });
  expect(await wiringCheck()).toEqual([]);

  // CC input mode: collector -> top rail via a drop beside the can, U_BK/U_EK readouts
  await page.getByLabel('Rejim').selectOption('ccInput');
  await expect(stand.locator('path[d="M590 412 V535"]')).toHaveCount(0);
  await expect(stand.locator('path[d="M680 115 V445 H650 V412"]')).toHaveCount(1); // top rail -> C pin
  // I_E meter in series: E pin -> meter -> Uek source "+" (UK)
  await expect(stand.locator('path[d="M590 412 V458 H700"]')).toHaveCount(1);
  await expect(stand.locator('path[d="M820 458 H985 V312 H972 Q962 302 952 312 H890 V320"]')).toHaveCount(1);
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
  expect(await wiringCheck()).toEqual([]);
});
