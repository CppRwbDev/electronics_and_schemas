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
