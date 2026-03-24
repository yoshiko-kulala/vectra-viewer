import { expect, test } from '@playwright/test'

test('app shell renders', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Vectra Viewer' })).toBeVisible()
  await expect(page.getByLabel('Point cloud viewer')).toBeVisible()
  await expect(page.getByLabel('Annotation sidebar')).toBeVisible()
})
