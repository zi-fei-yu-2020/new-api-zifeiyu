/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

import { ConsumptionDistributionChart } from '../consumption-distribution-chart'
import { ModelCharts } from '../model-charts'
import { ModelUsageComparison } from '../model-usage-comparison'

// The control uses the real chart spec. JSDOM cannot draw the canvas.
vi.mock('@visactor/react-vchart', () => ({
  VChart: ({
    spec,
  }: {
    spec: {
      type: string
      color?: { range?: string[] }
      theme?:
        | string
        | {
            colorScheme: {
              default: {
                palette: {
                  axisLabelFontColor: string
                  disableFontColor?: string
                }
              }
            }
          }
    }
  }) => (
    <div
      data-testid='dashboard-chart'
      data-chart-type={spec.type}
      data-axis-color={
        typeof spec.theme === 'object'
          ? spec.theme.colorScheme.default.palette.axisLabelFontColor
          : undefined
      }
      data-unselected-legend-color={
        typeof spec.theme === 'object'
          ? spec.theme.colorScheme.default.palette.disableFontColor
          : undefined
      }
      data-series-color={spec.color?.range?.[0]}
    />
  ),
}))
vi.mock('@visactor/vchart', () => ({
  ThemeManager: { setCurrentTheme: vi.fn() },
}))

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

test.each([
  {
    Component: ModelCharts,
    initial: 'Call Trend',
    initialType: 'area',
    target: 'Call Count Distribution',
    targetType: 'pie',
  },
  {
    Component: ConsumptionDistributionChart,
    initial: 'Bar Chart',
    initialType: 'bar',
    target: 'Area Chart',
    targetType: 'area',
  },
])(
  'shows the matching chart and pressed state after selecting $target with the keyboard',
  async ({ Component, initial, initialType, target, targetType }) => {
    const user = userEvent.setup()
    render(<Component data={[]} />)

    const initialButton = screen.getByRole('button', {
      name: initial,
      pressed: true,
    })
    const targetButton = screen.getByRole('button', {
      name: target,
      pressed: false,
    })
    expect(await screen.findByTestId('dashboard-chart')).toHaveAttribute(
      'data-chart-type',
      initialType
    )

    await user.tab()
    await user.tab()
    expect(targetButton).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(targetButton).toHaveFocus()
    expect(targetButton).toHaveAttribute('aria-pressed', 'true')
    expect(initialButton).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByTestId('dashboard-chart')).toHaveAttribute(
      'data-chart-type',
      targetType
    )
  }
)

test('keeps the selected model chart while its canvas colors follow the preset and recover missing tokens', async () => {
  const getComputedStyle = window.getComputedStyle.bind(window)
  const root = document.documentElement
  const bodyStyle = document.body.style
  const originalClass = root.className
  const originalPreset = document.body.getAttribute('data-theme-preset')
  const originalSwatch = bodyStyle.getPropertyValue('--chart-1')
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    if (
      !(element instanceof HTMLElement) ||
      element.style.display !== 'none' ||
      !element.style.color.startsWith('var(--')
    ) {
      return getComputedStyle(element, pseudo)
    }
    const dark = root.classList.contains('dark')
    const colors: Record<string, string> = {
      'var(--foreground)': dark ? 'rgb(237, 240, 249)' : 'rgb(25, 45, 71)',
      'var(--muted-foreground)': dark
        ? 'rgb(181, 190, 207)'
        : 'rgb(77, 96, 118)',
      'var(--card)': dark ? 'rgb(29, 34, 47)' : 'rgb(255, 255, 255)',
      'var(--border)': dark ? 'rgb(64, 71, 87)' : 'rgb(216, 227, 240)',
      'var(--chart-1)': bodyStyle.getPropertyValue('--chart-1'),
    }
    return {
      color: colors[element.style.color] || colors['var(--foreground)'],
    } as CSSStyleDeclaration
  })
  root.classList.remove('dark')
  document.body.removeAttribute('data-theme-preset')
  bodyStyle.setProperty('--chart-1', 'rgb(41, 104, 184)')
  const view = render(
    <ModelCharts
      data={[{ created_at: 1, model_name: 'chat', count: 3 }]}
      defaultChartTab='top'
    />
  )
  try {
    const chart = await screen.findByTestId('dashboard-chart')
    expect(chart).toHaveAttribute('data-series-color', '#2968b8')
    expect(chart).toHaveAttribute('data-axis-color', 'rgb(25, 45, 71)')
    expect(chart).toHaveAttribute(
      'data-unselected-legend-color',
      'rgb(77, 96, 118)'
    )
    await act(async () => {
      bodyStyle.setProperty('--chart-1', 'rgb(20, 124, 136)')
      document.body.dataset.themePreset = 'preset-test'
    })
    expect(chart).toHaveAttribute('data-chart-type', 'bar')
    expect(chart).toHaveAttribute('data-series-color', '#147c88')
    await act(async () => {
      bodyStyle.removeProperty('--chart-1')
      document.body.removeAttribute('data-theme-preset')
    })
    expect(chart).toHaveAttribute('data-series-color', '#255bd0')
    await act(async () => root.classList.add('dark'))
    expect(chart).toHaveAttribute('data-chart-type', 'bar')
    expect(chart).toHaveAttribute('data-axis-color', 'rgb(237, 240, 249)')
    expect(chart).toHaveAttribute(
      'data-unselected-legend-color',
      'rgb(181, 190, 207)'
    )
    expect(chart).not.toHaveAttribute('data-series-color', '#2968b8')
  } finally {
    view.unmount()
    root.className = originalClass
    bodyStyle.setProperty('--chart-1', originalSwatch)
    if (originalPreset === null) {
      document.body.removeAttribute('data-theme-preset')
    } else {
      document.body.setAttribute('data-theme-preset', originalPreset)
    }
  }
})

test('changes the table order and share denominator when comparing tokens with the keyboard', async () => {
  const user = userEvent.setup()
  render(
    <ModelUsageComparison
      data={[
        { created_at: 1, model_name: 'chat', count: 45, token_used: 1000 },
        { created_at: 2, model_name: 'chat', count: 30, token_used: 1000 },
        { created_at: 2, model_name: 'vision', count: 25, token_used: 8000 },
      ]}
    />
  )
  const table = screen.getByRole('table', { name: 'Top Models' })
  const leadingRow = () => within(table).getAllByRole('row')[1]
  expect(
    within(leadingRow()).getByRole('rowheader', { name: 'chat' })
  ).toBeVisible()
  expect(within(leadingRow()).getByText('75%')).toBeVisible()
  expect(
    within(leadingRow())
      .getByRole('cell', { name: '75%' })
      .querySelector<HTMLElement>('[style*="background-color"]')?.style
      .backgroundColor
  ).toBe('var(--chart-1)')

  const tokens = screen.getByRole('button', { name: 'By tokens' })
  tokens.focus()
  await user.keyboard(' ')

  expect(tokens).toHaveFocus()
  expect(tokens).toHaveAttribute('aria-pressed', 'true')
  expect(
    within(table).getByRole('columnheader', { name: 'Tokens' })
  ).toBeVisible()
  expect(
    within(leadingRow()).getByRole('rowheader', { name: 'vision' })
  ).toBeVisible()
  expect(within(leadingRow()).getByText('80%')).toBeVisible()
  expect(
    within(leadingRow())
      .getByRole('cell', { name: '80%' })
      .querySelector<HTMLElement>('[style*="background-color"]')?.style
      .backgroundColor
  ).toBe('var(--chart-3)')
  expect(within(table).getByText('10,000')).toBeVisible()
})
