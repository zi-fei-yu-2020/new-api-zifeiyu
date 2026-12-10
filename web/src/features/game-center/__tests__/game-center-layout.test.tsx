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
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { STATUS_QUERY_KEY } from '@/lib/status-query'

import { GameCenter } from '..'
import type { GameStatus } from '../api'

it('keeps the invitation code when switching game modes with the keyboard', async () => {
  const now = Date.now()
  const status: GameStatus = {
    day: '2026-10-29',
    week: '2026-10-26',
    run: null,
    server_time: now,
    resets_at: now + 3600000,
    settings: {
      enabled: true,
      rewards_enabled: false,
      daily_quota: 0,
      daily_budget: 0,
      weekly_budget: 0,
      reward_version: 3,
      first_token_quota: 0,
      subsequent_token_quota: 0,
    },
    budgets: {
      daily_quota: 0,
      daily_remaining: 0,
      weekly_pool: 0,
      first_token_quota: 0,
      subsequent_token_quota: 0,
      daily_reserved: 0,
      unlimited: true,
      max_run_reward: 0,
      can_start: true,
    },
  }
  const responses = {
    '/api/user/game': status,
    '/api/user/game/rewards': {
      budgets: status.budgets,
      week: status.week,
      enabled: true,
      rewards_enabled: false,
      server_time: now,
    },
    '/api/user/game/rankings': [],
    '/api/user/game/pvp/status': {
      enabled: true,
      min_stake: 500000,
      max_stake: 5000000,
      queue: null,
      match: null,
      server_time: now,
    },
    '/api/user/game/pvp/matches': { items: [], total: 0 },
    '/api/notice': '',
  }
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (!(url in responses)) throw new Error(`Unexpected request: ${url}`)
    return {
      data: { success: true, data: responses[url as keyof typeof responses] },
    }
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  client.setQueryData(STATUS_QUERY_KEY, {})
  const router = createRouter({
    routeTree: createRootRoute({ component: GameCenter }),
    history: createMemoryHistory(),
  })
  await router.load()
  const user = userEvent.setup()

  try {
    render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    )
    const modes = within(screen.getByRole('tablist', { name: 'Game modes' }))
    const daily = modes.getByRole('tab', {
      name: 'Daily challenge',
      selected: true,
    })
    const pvp = modes.getByRole('tab', { name: 'PvP duels' })
    expect(
      screen.getByRole('tabpanel', { name: 'Daily challenge' })
    ).toBeVisible()

    daily.focus()
    await user.keyboard('{ArrowRight}{Enter}')
    const invite = await screen.findByRole('textbox', { name: 'Invite code' })
    await user.type(invite, 'a1b2c3d4')

    pvp.focus()
    await user.keyboard('{ArrowLeft}{Enter}')
    expect(daily).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('tabpanel', { name: 'PvP duels' })).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'Invite code' })).toBeNull()

    await user.keyboard('{ArrowRight}{Enter}')
    expect(pvp).toHaveAttribute('aria-selected', 'true')
    const activeMode = screen.getByRole('tabpanel', { name: 'PvP duels' })
    expect(
      within(activeMode).getByRole('textbox', { name: 'Invite code' })
    ).toHaveValue('a1b2c3d4')
  } finally {
    cleanup()
    client.clear()
  }
})
