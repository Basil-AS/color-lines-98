import { expect, test } from '@playwright/test';

for (const theme of ['modern', 'lines98plus', 'colorlines92']) {
  test(`${theme}: board scale survives reload and retains square cells`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript((theme) => {
      if (!localStorage.getItem('colorlines_theme')) localStorage.setItem('colorlines_theme', theme);
      localStorage.setItem('colorlines_lang', 'en');
    }, theme);
    await page.goto('/');
    const picture = page.locator(theme === 'colorlines92' ? '.dos-screen' : '.board-grid');
    await expect(picture).toBeVisible();
    const before = (await picture.boundingBox())!.width;
    const controls = page.locator('.quick-scale').getByRole('group', { name: 'Board size' });
    await controls.getByRole('button', { name: 'Board size: Decrease' }).click();
    await expect.poll(async () => (await picture.boundingBox())!.width).toBeLessThan(before * 0.94);
    await expect(controls.getByRole('button', { name: /Reset to 100% \(90%\)/ })).toBeVisible();
    await page.reload();
    await expect(controls.getByRole('button', { name: /Reset to 100% \(90%\)/ })).toBeVisible();
    await controls.getByRole('button', { name: 'Board size: Increase' }).click();
    await expect.poll(async () => Math.abs((await picture.boundingBox())!.width - before)).toBeLessThan(3);
    await expect(page.locator('.board-cell')).toHaveCount(81);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('small phone has persistent board and text controls without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addInitScript(() => { localStorage.setItem('colorlines_lang', 'en'); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Board', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Board size: Decrease' }).click();
  await dialog.getByRole('button', { name: 'Interface text size: Increase' }).click();
  await expect(dialog.getByRole('button', { name: /Board size: Reset to 100% \(90%\)/ })).toBeVisible();
  await expect(dialog.getByRole('button', { name: /Interface text size: Reset to 100% \(110%\)/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.reload();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui-text-scale').trim())).toBe('1.1');
  expect(await page.evaluate(() => localStorage.getItem('colorlines_board_scale'))).toBe('90');
  await expect(page.locator('.board-cell')).toHaveCount(81);
});
