import { expect, test } from '@playwright/test'

for (const width of [390, 1440]) {
  test(`demonstração e login em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page).toHaveTitle('MD Gestão BJJ')
    await expect(
      page.getByText('Dados demonstrativos', { exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Visão geral' }),
    ).toBeVisible()
    await page.getByLabel('Período da frequência').selectOption('30')
    await expect(page.getByLabel('Período da frequência')).toHaveValue('30')
    await page.getByRole('button', { name: 'Registrar presença' }).click()
    await expect(
      page.getByRole('dialog', { name: 'Entre na sua conta' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    if (width < 741)
      await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page
      .getByRole('navigation')
      .getByRole('button', { name: 'Alunos', exact: true })
      .click()
    await page
      .getByRole('searchbox', { name: 'Buscar por nome ou e-mail' })
      .fill('Bruna Martins')
    await expect(
      page.getByRole('cell', { name: 'Bruna Martins' }),
    ).toBeVisible()
    await expect(
      page.getByRole('cell', { name: 'Rafael Almeida' }),
    ).toHaveCount(0)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
  })
}
