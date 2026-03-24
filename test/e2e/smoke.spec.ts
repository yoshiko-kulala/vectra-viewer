import { expect, test } from '@playwright/test'

test('app shell renders with canvas', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Vectra Viewer' })).toBeVisible()
  await expect(page.getByLabel('Point cloud viewer')).toBeVisible()
  await expect(page.locator('canvas.viewer-canvas')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reset View' })).toBeEnabled()
  await expect(page.getByLabel('Annotation sidebar')).toBeVisible()
})
