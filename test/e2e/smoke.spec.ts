import { expect, test } from '@playwright/test'

test('annotation yaml loads, sidebar list selects, marker click works, and visibility toggles', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Vectra Viewer' })).toBeVisible()
  await expect(page.locator('canvas.viewer-canvas')).toBeVisible()
  await expect(page.getByText('Load PCD File')).toBeVisible()

  await page.getByRole('button', { name: 'Load Sample YAML' }).click()
  await expect(page.getByText('Annotations: 2')).toBeVisible()
  await expect(page.getByText('Annotation visibility: ON')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute('data-annotation-count', '2')
  await expect(page.getByText('No annotation selected.')).toBeVisible()

  await page.getByRole('button', { name: 'Guide Board A signboard_001' }).click()
  await expect(page.getByText('Selected annotation: signboard_001')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute(
    'data-selected-annotation-id',
    'signboard_001',
  )
  await expect(page.getByRole('heading', { name: 'Attachment Viewer' })).toBeVisible()
  await expect(page.locator('iframe.attachment-pdf')).toBeVisible()

  const canvas = page.locator('canvas.viewer-canvas')
  const box = await canvas.boundingBox()
  if (box === null) {
    throw new Error('viewer canvas is not visible')
  }

  await canvas.click({
    position: {
      x: box.width / 2,
      y: box.height / 2,
    },
  })

  await expect(page.getByText('Selected annotation: signboard_001')).toBeVisible()

  await page.getByRole('button', { name: 'Annotations ON' }).click()
  await expect(page.getByText('Annotation visibility: OFF')).toBeVisible()
  await expect(page.getByText('No annotation selected.')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute('data-annotation-count', '0')
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute('data-selected-annotation-id', '')
})
