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
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'

import type { UserChartsFilters } from '@/features/dashboard/types'
import { api } from '@/lib/api'
import {
  DEFAULT_CURRENCY_CONFIG,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { UserCharts } from '../user-charts'

vi.mock('@visactor/react-vchart', () => ({ VChart: () => null }))
vi.mock('@visactor/vchart', () => ({
  ThemeManager: { setCurrentTheme: vi.fn() },
}))

function UserChartsFixture() {
  const [filters, setFilters] = useState<UserChartsFilters>({
    timeGranularity: 'day',
    selectedRange: 7,
    topUserLimit: 5,
  })
  return <UserCharts filters={filters} onFiltersChange={setFilters} />
}

test('ranks the selected users by quota and updates their share without fetching on a limit change', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const request = vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: [
        { username: 'review', quota: 5 },
        { username: 'batch', quota: 60 },
        { username: 'images', quota: 20 },
        { username: 'chat', quota: 10 },
        { username: 'support', quota: 4 },
        { username: 'offline-job', quota: 1 },
      ].map((row) => ({ ...row, created_at: 1789387200 })),
    },
  })
  useSystemConfigStore.getState().setConfig({
    currency: { ...DEFAULT_CURRENCY_CONFIG, quotaPerUnit: 1 },
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const view = render(
    <QueryClientProvider client={client}>
      <UserChartsFixture />
    </QueryClientProvider>
  )
  try {
    const user = userEvent.setup()
    const ranking = within(
      await screen.findByRole('table', { name: 'User Consumption Ranking' })
    )
    const leadingRow = within(ranking.getAllByRole('row')[1])
    expect(leadingRow.getByRole('rowheader', { name: 'batch' })).toBeVisible()
    expect(leadingRow.getByText('$60.00')).toBeVisible()
    expect(leadingRow.getByText('60.61%')).toBeVisible()
    expect(
      ranking.queryByRole('rowheader', { name: 'offline-job' })
    ).not.toBeInTheDocument()

    const top10 = screen.getByRole('tab', { name: 'Top 10' })
    top10.focus()
    await user.keyboard('{Enter}')
    expect(
      ranking.getByRole('rowheader', { name: 'offline-job' })
    ).toBeVisible()
    expect(leadingRow.getByText('60%')).toBeVisible()
    expect(ranking.getByText('$100.00')).toBeVisible()
    expect(request).toHaveBeenCalledOnce()
  } finally {
    view.unmount()
    client.clear()
    useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  }
})
