import { expect, test } from '@playwright/test'

test('annotation yaml loads and marker visibility toggles', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Vectra Viewer' })).toBeVisible()
  await expect(page.locator('canvas.viewer-canvas')).toBeVisible()

  await page.getByRole('button', { name: 'Load Sample YAML' }).click()
  await expect(page.getByText('Annotations: 2')).toBeVisible()
  await expect(page.getByText('Annotation visibility: ON')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute('data-annotation-count', '2')

  await page.getByRole('button', { name: 'Annotations ON' }).click()
  await expect(page.getByText('Annotation visibility: OFF')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute('data-annotation-count', '0')
})
