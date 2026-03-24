import { expect, test } from '@playwright/test'

test('app loads sample pcd and shows loaded point count', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Vectra Viewer' })).toBeVisible()
  await expect(page.locator('canvas.viewer-canvas')).toBeVisible()

  await page.getByRole('button', { name: 'Load Sample PCD' }).click()

  await expect(page.getByText('Loaded points: 12')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute('data-point-count', '12')
})
