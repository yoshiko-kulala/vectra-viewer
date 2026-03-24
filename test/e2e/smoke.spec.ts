import { expect, test } from '@playwright/test'

test('app loads sample pcd and keeps las actions available', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Vectra Viewer' })).toBeVisible()
  await expect(page.locator('canvas.viewer-canvas')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Load Sample LAS' })).toBeVisible()
  await expect(page.getByText('Load LAS File')).toBeVisible()

  await page.getByRole('button', { name: 'Load Sample PCD' }).click()

  await expect(page.getByText('Rendered points: 12')).toBeVisible()
  await expect(page.getByText('Source points: 12')).toBeVisible()
  await expect(page.getByText('Source: sample.pcd (embedded)')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute('data-point-count', '12')
})
