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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type { QuotaDataItem } from '@/features/dashboard/types'
import { api } from '@/lib/api'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useAuthStore } from '@/stores/auth-store'
import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { SummaryCards } from '../summary-cards'

let client: QueryClient

async function renderSummary() {
  const router = createRouter({
    routeTree: createRootRoute({ component: SummaryCards }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(STATUS_QUERY_KEY, { display_in_currency: true })
  useSystemConfigStore
    .getState()
    .setConfig({ currency: { ...DEFAULT_CURRENCY_CONFIG, quotaPerUnit: 1 } })
  vi.spyOn(api, 'get').mockResolvedValue({ data: { success: true, data: [] } })
})

afterEach(() => {
  client.clear()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  localStorage.clear()
})

it.each([
  [1000009711646.25, '$1,000,009,711,646.25'],
  [200, '$200'],
  [-1000009711646.25, '-$1,000,009,711,646.25'],
])(
  'keeps the full balance %s within a responsive, wrappable container',
  async (quota, text) => {
    useAuthStore.getState().auth.setUser({
      id: 1,
      username: 'balance-user',
      role: 1,
      quota,
      used_quota: 0,
      request_count: 0,
    })
    await renderSummary()
    const amount = await screen.findByText(text)
    expect(amount).toHaveClass('wrap-anywhere', 'max-w-full')
    expect(amount).not.toHaveClass('truncate', 'whitespace-nowrap')
    expect(amount).toHaveClass(
      'text-[length:clamp(1rem,var(--balance-font-size),2.75rem)]'
    )
    expect(amount.style.getPropertyValue('--balance-font-size')).toMatch(
      /^\d+(\.\d+)?cqi$/
    )
    expect(screen.getByRole('complementary')).toHaveClass(
      '@container',
      'min-w-0'
    )
    expect(screen.getByRole('button', { name: 'Wallet' })).toHaveAttribute(
      'href',
      '/wallet'
    )
  }
)

it.each([
  { history: 'empty', amount: '$0', success: true },
  { history: 'unavailable', amount: '--', success: false },
])(
  'shows an empty plot and preserves credit when history is $history',
  async ({ amount, success }) => {
    useAuthStore
      .getState()
      .auth.setUser({ id: 1, username: 'balance-user', role: 1, quota: 250 })
    vi.mocked(api.get).mockResolvedValueOnce({ data: { success, data: [] } })
    await renderSummary()

    const trend = screen.getByRole('group', { name: '24-hour activity' })
    expect(await within(trend).findByText('No data available')).toBeVisible()
    expect(within(trend).getByRole('status')).toHaveTextContent(amount)
    expect(within(trend).queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(
      within(screen.getByRole('complementary')).getByText('$250')
    ).toBeVisible()
  }
)

it('shows the 24-hour usage beside the balance and keeps the historical totals separate', async () => {
  useAuthStore.getState().auth.setUser({
    id: 1,
    username: 'balance-user',
    role: 1,
    quota: 250,
    used_quota: 120,
    request_count: 35,
  })
  const now = Math.floor(Date.now() / 1_000)
  let resolveUsage!: (rows: QuotaDataItem[]) => void
  const usageResponse = new Promise<{
    data: { success: boolean; data: QuotaDataItem[] }
  }>((resolve) => {
    resolveUsage = (rows) => resolve({ data: { success: true, data: rows } })
  })
  vi.mocked(api.get).mockImplementation(async (url) =>
    url === '/api/data/self'
      ? usageResponse
      : { data: { data: { display_in_currency: true } } }
  )

  await renderSummary()

  const summary = screen.getByRole('region', { name: '24-hour activity' })
  const trend = within(summary).getByRole('group', { name: '24-hour activity' })
  expect(trend).toHaveAttribute('aria-busy', 'true')
  expect(within(trend).queryByText('$0')).not.toBeInTheDocument()
  expect(
    within(within(summary).getByRole('complementary')).getByText('$250')
  ).toBeVisible()

  resolveUsage([
    { created_at: now - 7200, model_name: 'model-a', quota: 10, count: 4 },
    { created_at: now - 3600, model_name: 'model-a', quota: 15, count: 7 },
    { created_at: now - 3600, model_name: 'model-b', quota: 0, count: 5 },
    { created_at: now - 3600, model_name: 'model-c', quota: 0, count: 3 },
    { created_at: now - 3600, model_name: 'model-d', quota: 0, count: 1 },
  ])

  expect(await within(trend).findByText('$25')).toBeVisible()
  expect(trend).toHaveAttribute('aria-busy', 'false')
  const models = within(summary).getByRole('table', { name: 'Requests (24h)' })
  const model = within(models).getByRole('row', { name: /^model-a/ })
  expect(within(model).getByText('11')).toBeVisible()
  expect(within(model).getByText('55%')).toBeVisible()
  const other = within(models).getByRole('row', { name: /^Other/ })
  expect(within(other).getByText('5%')).toBeVisible()
  expect(
    within(
      within(summary).getByRole('group', { name: 'Historical Usage' })
    ).getByText('$120')
  ).toBeVisible()
  expect(
    within(
      within(summary).getByRole('group', { name: 'Request Count' })
    ).getByText('35')
  ).toBeVisible()
})

it('inspects only recorded hours in order with the keyboard and returns to the same 24-hour totals without refetching', async () => {
  useAuthStore.getState().auth.setUser({
    id: 1,
    username: 'balance-user',
    role: 1,
    quota: 250,
  })
  const hour = Math.floor(Date.now() / 3_600_000) * 3_600
  const early = hour - 14_400
  const late = hour - 3_600
  const request = vi.mocked(api.get).mockResolvedValue({
    data: {
      success: true,
      data: [
        { created_at: late, model_name: 'vision', quota: 14, count: 9 },
        { created_at: early, model_name: 'chat', quota: 5, count: 4 },
        { created_at: early, model_name: 'vision', quota: 3, count: 2 },
      ],
    },
  })
  const user = userEvent.setup()
  await renderSummary()

  const trend = within(screen.getByRole('group', { name: '24-hour activity' }))
  const readout = within(trend.getByRole('status'))
  const recordedHours = within(
    await trend.findByRole('radiogroup', { name: 'Recorded hours' })
  )
  const total = trend.getByRole('button', { name: '24-hour total' })
  expect(total).toHaveAttribute('aria-pressed', 'true')
  expect(readout.getByText('$22')).toBeVisible()
  expect(readout.getByText('15')).toBeVisible()
  expect(recordedHours.getAllByRole('radio')).toHaveLength(2)
  const [first, last] = recordedHours.getAllByRole('radio')

  total.focus()
  await user.tab()
  await user.tab()
  await user.tab()
  expect(first).toHaveFocus()
  await user.keyboard(' ')
  expect(first).toBeChecked()
  expect(total).toHaveAttribute('aria-pressed', 'false')
  expect(readout.getByText('$8')).toBeVisible()
  expect(readout.getByText('6')).toBeVisible()
  const hourLabel = first.getAttribute('aria-label')?.replaceAll(/\s+/g, ' ')
  expect(hourLabel).toBeTruthy()
  expect(trend.getByRole('status')).toHaveTextContent(hourLabel ?? '')

  await user.keyboard('{ArrowRight}')
  expect(last).toHaveFocus()
  expect(last).toBeChecked()
  expect(readout.getByText('$14')).toBeVisible()
  expect(readout.getByText('9')).toBeVisible()

  const previous = trend.getByRole('button', { name: 'Previous' })
  await user.click(previous)
  expect(first).toBeChecked()
  expect(readout.getByText('$8')).toBeVisible()

  await user.click(last)
  expect(last).toBeChecked()
  expect(readout.getByText('$14')).toBeVisible()

  await user.click(total)
  expect(total).toHaveFocus()
  expect(total).toHaveAttribute('aria-pressed', 'true')
  expect(
    recordedHours.queryByRole('radio', { checked: true })
  ).not.toBeInTheDocument()
  expect(readout.getByText('$22')).toBeVisible()
  expect(readout.getByText('15')).toBeVisible()
  expect(
    request.mock.calls.filter(([url]) => url === '/api/data/self')
  ).toHaveLength(1)
})
