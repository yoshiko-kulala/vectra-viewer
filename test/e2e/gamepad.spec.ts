import { expect, test } from '@playwright/test'

test('controller selection and mapping can be changed', async ({ page }) => {
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 12 }, () => ({ pressed: false, touched: false, value: 0 }))
    const mockGamepad = {
      axes: [0, 0, 0, 0],
      buttons,
      connected: true,
      id: 'Ubuntu Test Controller',
      index: 0,
      mapping: 'standard',
      timestamp: 1,
      vibrationActuator: null,
      hapticActuators: [],
    }
    Object.defineProperty(navigator, 'getGamepads', {
      configurable: true,
      value: () => [mockGamepad],
    })
  })

  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Controller: None' })).toBeVisible()
  await page.getByRole('button', { name: 'Controller: None' }).click()
  await page.getByLabel('Device').selectOption('0:Ubuntu Test Controller')
  await expect(
    page.getByRole('button', { name: /Controller: Ubuntu Test Controller/ }),
  ).toBeVisible()

  const mappingSelects = page.locator('.gamepad-mapping-grid select')
  await mappingSelects.nth(0).selectOption('0')
  await mappingSelects.nth(1).selectOption('1')
  await mappingSelects.nth(2).selectOption('2')
  await mappingSelects.nth(3).selectOption('3')
  await mappingSelects.nth(4).selectOption('6')
  await mappingSelects.nth(5).selectOption('7')
  await mappingSelects.nth(6).selectOption('5')
  await page.getByLabel(/Deadzone/).fill('0.2')
  await page.getByLabel('Invert move').uncheck()

  const saved = await page.evaluate(() => localStorage.getItem('vectra-viewer.gamepad-settings.v1'))
  expect(saved).toContain('"moveAxis":0')
  expect(saved).toContain('"strafeAxis":1')
  expect(saved).toContain('"rollLeftButton":6')
  expect(saved).toContain('"rollRightButton":7')
  expect(saved).toContain('"boostButton":5')
  expect(saved).toContain('"deadzone":0.2')
})
