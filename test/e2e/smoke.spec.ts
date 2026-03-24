import { expect, test } from '@playwright/test'

test('display mode controls react to loaded attributes', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Vectra Viewer' })).toBeVisible()
  await expect(page.locator('canvas.viewer-canvas')).toBeVisible()

  const modeSelect = page.locator('#display-mode-select')
  await expect(modeSelect).toHaveValue('mono')
  await expect(modeSelect.locator('option[value="rgb"]')).toBeDisabled()
  await expect(modeSelect.locator('option[value="intensity"]')).toBeDisabled()

  await page.getByRole('button', { name: 'Load Sample PCD' }).click()

  await expect(page.getByText('Rendered points: 12')).toBeVisible()
  await expect(page.getByText('Mode: mono')).toBeVisible()
  await expect(modeSelect.locator('option[value="rgb"]')).toBeDisabled()
  await expect(modeSelect.locator('option[value="intensity"]')).toBeDisabled()

  await page.locator('#point-size-range').fill('0.1')
  await expect(page.locator('#point-size-range')).toHaveValue('0.1')
})
