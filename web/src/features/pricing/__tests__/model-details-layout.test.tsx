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
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { api } from '@/lib/api'

import { ModelDetailsDrawer } from '../components/model-details'

vi.mock('@visactor/react-vchart', () => ({ VChart: () => null }))

it('wraps the full model name and keeps keyboard tab selection in the detail drawer', async () => {
  const user = userEvent.setup()
  const name = 'provider/model-with-a-long-name-and-a-version-suffix-20260906'
  vi.spyOn(api, 'get').mockResolvedValue({
    data: { success: true, data: { groups: [], series: [] } },
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })

  try {
    render(
      <QueryClientProvider client={client}>
        <ModelDetailsDrawer
          open
          onOpenChange={vi.fn()}
          model={{
            id: 1,
            model_name: name,
            quota_type: 0,
            model_ratio: 1,
            completion_ratio: 1,
            enable_groups: [],
            group_ratio: {},
          }}
          groupRatio={{}}
          usableGroup={{}}
          endpointMap={{}}
          autoGroups={[]}
          priceRate={1}
          usdExchangeRate={1}
          tokenUnit='M'
        />
      </QueryClientProvider>
    )
    const dialog = within(await screen.findByRole('dialog', { name }))
    expect(dialog.getByRole('heading', { name, level: 1 })).toHaveClass(
      '[overflow-wrap:anywhere]'
    )

    const overview = dialog.getByRole('tab', { name: 'Overview' })
    const performance = dialog.getByRole('tab', { name: 'Performance' })
    overview.focus()
    await user.keyboard('{ArrowRight}')
    expect(performance).toHaveFocus()
    expect(overview).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{Enter}')
    expect(performance).toHaveAttribute('aria-selected', 'true')
    expect(dialog.getByRole('tabpanel', { name: 'Performance' })).toBeVisible()
  } finally {
    cleanup()
    client.clear()
  }
})
