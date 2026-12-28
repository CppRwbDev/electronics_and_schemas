import { expect, test } from '@playwright/test';

test('home lists labs and opens Wheatstone', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Virtual elektronika laboratoriyasi' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Uitston ko‘prigi' })).toBeVisible();

  await page.getByRole('button', { name: 'Ochish' }).first().click();
  await expect(page).toHaveURL(/#\/lab\/wheatstone/);
  await expect(page.getByRole('heading', { name: 'Uitston ko‘prigi' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Stend' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Galvanometr' })).toBeVisible();
});
