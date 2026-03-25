import { expect, test } from '@playwright/test'

test('annotation yaml loads, placement adds point, edit/delete/export works, and visibility toggles', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Vectra Viewer' })).toBeVisible()
  await expect(page.locator('canvas.viewer-canvas')).toBeVisible()
  await expect(page.getByText('Load PCD File')).toBeVisible()

  await page.getByRole('button', { name: 'Load Sample YAML' }).click()
  await expect(page.getByText('Annotations: 2')).toBeVisible()
  await expect(page.getByText('Annotation visibility: ON')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute('data-annotation-count', '2')
  await expect(page.getByText('No annotation selected.')).toBeVisible()

  await page.getByRole('button', { name: 'Placement OFF' }).click()
  await expect(page.getByRole('button', { name: 'Placement ON' })).toBeVisible()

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

  await expect(page.getByText('Annotations: 3')).toBeVisible()
  await expect(page.getByRole('button', { name: 'New Annotation 001 added_001' })).toBeVisible()

  await page.getByRole('button', { name: 'Placement ON' }).click()
  await expect(page.getByRole('button', { name: 'Placement OFF' })).toBeVisible()

  await page.getByRole('button', { name: 'Guide Board A signboard_001' }).click()
  await expect(page.getByText('Selected annotation: signboard_001')).toBeVisible()

  await page.getByLabel('Title').fill('Guide Board A (Edited)')
  await expect(page.getByRole('button', { name: 'Guide Board A (Edited) signboard_001' })).toBeVisible()

  await page.getByLabel('Description').fill('Updated description from e2e.')
  await expect(page.getByText('Updated description from e2e.')).toBeVisible()

  await page.getByLabel('Attachment Type').selectOption('text')
  await page.getByLabel('Attachment Path').fill('/sample-data/__missing__.txt')
  await expect(page.getByText('Attachment: text (/sample-data/__missing__.txt)')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save YAML' })).toBeVisible()
  await expect(page.locator('iframe.attachment-text-frame')).toHaveCount(0)
  await expect(page.getByText('Text attachment could not be loaded:')).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download YAML' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('annotations.yaml')

  await page.getByRole('button', { name: 'Delete Annotation' }).click()
  await expect(page.getByText('Annotations: 2')).toBeVisible()
  await expect(page.getByText('No annotation selected.')).toBeVisible()

  await page.getByRole('button', { name: 'Annotations ON' }).click()
  await expect(page.getByText('Annotation visibility: OFF')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute('data-annotation-count', '0')
})
