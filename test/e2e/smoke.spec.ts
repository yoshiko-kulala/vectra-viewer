import { Buffer } from 'node:buffer'
import { expect, test } from '@playwright/test'

test('yaml file load, placement/edit/delete/export, and visibility toggles work', async ({
  page,
}) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Vectra Viewer' })).toBeVisible()
  await expect(page.locator('canvas.viewer-canvas')).toBeVisible()
  await expect(page.getByText('Load PCD File')).toBeVisible()
  await expect(page.getByText('Load LAS File')).toBeVisible()
  await expect(page.getByText('Load PLY File')).toBeVisible()
  await expect(page.getByText('Load YAML', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Flight OFF' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Controller: None' })).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute(
    'data-keyboard-flight-mode',
    'off',
  )
  await expect(page.getByRole('button', { name: 'Load Sample PCD' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Load Sample LAS' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Load Sample YAML' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Save YAML' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Controller: None' }).click()
  await expect(page.getByRole('heading', { name: 'Controller Settings (Ubuntu)' })).toBeVisible()
  await expect(page.getByText('No controller detected.')).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()

  await page.getByRole('button', { name: 'Flight OFF' }).click()
  await expect(page.getByRole('button', { name: 'Flight ON' })).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute(
    'data-keyboard-flight-mode',
    'on',
  )
  await page.keyboard.down('w')
  await page.keyboard.down('e')
  await page.keyboard.down('d')
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(100)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.up('d')
  await page.keyboard.up('w')
  await page.keyboard.up('e')
  await page.getByRole('button', { name: 'Flight ON' }).click()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute(
    'data-keyboard-flight-mode',
    'off',
  )

  const yamlText = [
    'annotations:',
    '  - id: signboard_001',
    '    title: Guide Board A',
    '    description: Initial description.',
    '    position:',
    '      x: 1',
    '      y: 2',
    '      z: 3',
    '    attachment:',
    '      type: pdf',
    '      path: ./docs/guide_a.pdf',
    '  - id: memo_001',
    '    title: Safety Memo',
    '    description: Stay alert.',
    '    position:',
    '      x: -1',
    '      y: 0',
    '      z: 1',
  ].join('\n')

  await page.getByLabel('Load YAML').setInputFiles({
    name: 'annotations.yaml',
    mimeType: 'text/yaml',
    buffer: Buffer.from(yamlText, 'utf-8'),
  })

  await expect(page.getByText('Annotations: 2')).toBeVisible()
  await expect(page.getByText('Annotation visibility: ON')).toBeVisible()
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute(
    'data-annotation-count',
    '2',
  )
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
  await expect(
    page.getByRole('button', { name: 'Guide Board A (Edited) signboard_001' }),
  ).toBeVisible()

  await page.getByLabel('Description').fill('Updated description from e2e.')
  await expect(page.getByText('Updated description from e2e.')).toBeVisible()

  await page.getByLabel('Attachment Type').selectOption('text')
  await page.getByLabel('Attachment Path').fill('/sample-data/__missing__.txt')
  await expect(page.getByText('Attachment: text (/sample-data/__missing__.txt)')).toBeVisible()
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
  await expect(page.locator('.viewer-canvas-container')).toHaveAttribute(
    'data-annotation-count',
    '0',
  )
})
