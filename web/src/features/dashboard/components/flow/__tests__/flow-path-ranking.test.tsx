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
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

import { FlowCharts } from '../flow-charts'

// jsdom cannot draw the chart. Expose the highlighted links at the canvas boundary.
vi.mock('@visactor/react-vchart', () => ({
  VChart: ({
    spec,
  }: {
    spec: {
      data: {
        values: { links: { highlighted?: boolean; targetLabel: string }[] }[]
      }[]
    }
  }) => (
    <output aria-label='Highlighted links'>
      {spec.data[0]?.values[0]?.links
        .filter((link) => link.highlighted)
        .map((link) => link.targetLabel)
        .join(', ')}
    </output>
  ),
}))
vi.mock('@visactor/vchart', () => ({
  ThemeManager: { setCurrentTheme: vi.fn() },
}))

test('pressing a masked terminal path highlights the existing graph without revealing channels or refetching', async () => {
  const request = vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: [
        {
          user_id: 2,
          username: 'reader',
          use_group: 'staff',
          model_name: 'vision',
          channel_id: 2,
          channel_name: 'internal-images',
          quota: 80,
          count: 1,
        },
        {
          user_id: 2,
          username: 'reader',
          use_group: 'staff',
          model_name: 'chat',
          channel_id: 3,
          channel_name: 'internal-chat',
          quota: 20,
          count: 3,
        },
      ],
    },
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  useAuthStore
    .getState()
    .auth.setUser({ id: 1, username: 'admin', role: ROLE.ADMIN })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const view = render(
    <QueryClientProvider client={client}>
      <FlowCharts sensitiveVisible={false} />
    </QueryClientProvider>
  )
  try {
    const user = userEvent.setup()
    const paths = within(
      await screen.findByRole('region', { name: 'Model → Channel' })
    )
    const vision = paths.getByRole('button', { name: /^vision/ })
    expect(within(vision).getByText('80%')).toBeVisible()
    expect(paths.queryByText(/internal-/)).not.toBeInTheDocument()

    vision.focus()
    await user.keyboard('{Enter}')
    expect(vision).toHaveFocus()
    expect(vision).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByLabelText('Highlighted links')).toHaveTextContent(
      'vision'
    )

    await user.keyboard('{Enter}')
    expect(vision).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByLabelText('Highlighted links')).toBeEmptyDOMElement()

    const byRequests = screen.getByRole('tab', { name: 'By requests' })
    byRequests.focus()
    await user.keyboard('{Enter}')
    const leading = paths.getAllByRole('button')[0]
    expect(leading).toHaveAccessibleName(/^chat/)
    expect(within(leading).getByText('75%')).toBeVisible()
    expect(request).toHaveBeenCalledOnce()
  } finally {
    view.unmount()
    client.clear()
    useAuthStore.setState(useAuthStore.getInitialState(), true)
  }
})
