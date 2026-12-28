import { expect, test } from '@playwright/test';

// Expected truth tables from the PDF (Boolean algebra).
const TABLES: Record<string, number[]> = {
  and: [0, 0, 0, 1],
  or: [0, 1, 1, 1],
  xor: [0, 1, 1, 0],
  not: [1, 1, 0, 0],
  nand: [1, 1, 1, 0],
};

for (const [gate, expected] of Object.entries(TABLES)) {
  test(`logic gate ${gate}: full truth table and report`, async ({ page }) => {
    await page.goto('/#/lab/logic-gates');
    await page.getByLabel('Amal').selectOption(gate);

    // run all 4 input combinations
    await page.getByRole('button', { name: 'Barcha kombinatsiyalar' }).click();

    const table = page.locator('section.panel').filter({ hasText: 'Rostlik jadvali' }).locator('table');
    const rows = table.locator('tbody tr');
    await expect(rows).toHaveCount(4);
    for (let i = 0; i < 4; i += 1) {
      const cells = rows.nth(i).locator('td');
      await expect(cells.nth(3)).toHaveText(String(expected[i])); // Chiqish
      await expect(cells.nth(5)).toContainText('Yaxshi'); // Holat
    }

    // Boolean law check
    await page.getByLabel('Qonun').selectOption('commutative');
    await page.getByRole('button', { name: 'Tekshirish' }).click();
    await expect(page.getByText('Bajarildi')).toBeVisible();

    // report page
    await page.getByRole('button', { name: 'Hisobot', exact: true }).click();
    await expect(page.getByText('Talaba ismi')).toBeVisible();
    await page.getByRole('button', { name: 'Tajribaga qaytish' }).click();
  });
}

test('logic trainer panel: switches drive lamp, symbol follows gate', async ({ page }) => {
  await page.goto('/#/lab/logic-gates');

  const lampGlow = page.getByTestId('logic-lamp-glow');
  const switchA = page.getByTestId('logic-switch-a');
  const switchB = page.getByTestId('logic-switch-b');

  // AND with both inputs 0 -> lamp off
  await expect(page.getByTestId('logic-gate-and')).toBeVisible();
  await expect(lampGlow).toHaveCount(0);

  // flip A via the panel tumbler -> still off for AND
  await switchA.click();
  await expect(page.getByRole('button', { name: 'A: 1' })).toBeVisible();
  await expect(lampGlow).toHaveCount(0);

  // flip B via tumbler -> AND output 1 -> lamp on
  await switchB.click();
  await expect(lampGlow).toBeVisible();

  // OR gate symbol swaps in; A=1,B=1 -> still lit
  await page.getByLabel('Amal').selectOption('or');
  await expect(page.getByTestId('logic-gate-or')).toBeVisible();
  await expect(page.getByTestId('logic-gate-and')).toHaveCount(0);
  await expect(lampGlow).toBeVisible();

  // NOT uses only A: set B back to 0 via tumbler, output follows A=1 -> NOT gives 0
  await switchB.click();
  await page.getByLabel('Amal').selectOption('not');
  await expect(page.getByTestId('logic-gate-not')).toBeVisible();
  await expect(lampGlow).toHaveCount(0);
  await switchA.click(); // A -> 0, NOT output -> 1
  await expect(lampGlow).toBeVisible();
});
