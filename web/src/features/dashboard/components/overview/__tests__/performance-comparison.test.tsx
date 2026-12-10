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
import { expect, test, vi } from 'vitest'

import { api } from '@/lib/api'

import { PerformanceHealthPanel } from '../performance-health-panel'

test('sorts measured latency with the keyboard while retaining the weighted reference and placing unknown latency last', async () => {
  const request = vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: {
        summary: { success_rate: 95, avg_latency_ms: 410, avg_tps: 15 },
        models: [
          {
            model_name: 'long-context',
            success_rate: 95,
            avg_latency_ms: 800,
            avg_tps: 15,
          },
          {
            model_name: 'unknown-latency',
            success_rate: 0,
            avg_latency_ms: 0,
            avg_tps: 0,
          },
          {
            model_name: 'short-context',
            success_rate: 98,
            avg_latency_ms: 200,
            avg_tps: 12,
          },
        ],
      },
    },
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const view = render(
    <QueryClientProvider client={client}>
      <PerformanceHealthPanel />
    </QueryClientProvider>
  )
  try {
    const user = userEvent.setup()
    await screen.findByRole('rowheader', { name: 'short-context' })
    const latency = screen.getByRole('button', { name: 'Average latency' })
    latency.focus()
    await user.keyboard('{Enter}')
    const headers = () =>
      screen.getAllByRole('rowheader').map((cell) => cell.textContent)
    expect(latency).toHaveFocus()
    expect(
      screen.getByRole('columnheader', { name: 'Average latency' })
    ).toHaveAttribute('aria-sort', 'ascending')
    expect(headers()).toEqual([
      'All models',
      'short-context',
      'long-context',
      'unknown-latency',
    ])
    const summary = within(screen.getAllByRole('row')[1])
    expect(summary.getByRole('cell', { name: '410ms' })).toBeVisible()
    expect(summary.getByRole('cell', { name: '15.0 t/s' })).toBeVisible()

    await user.keyboard('{Enter}')
    expect(headers()).toEqual([
      'All models',
      'long-context',
      'short-context',
      'unknown-latency',
    ])
    expect(request).toHaveBeenCalledOnce()
  } finally {
    view.unmount()
    client.clear()
  }
})
