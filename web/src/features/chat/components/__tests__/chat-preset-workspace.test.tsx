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
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { Route } from '@/routes/_authenticated/chat/$chatId'

it('shows the selected preset in its own workspace and keeps missing presets recoverable', async () => {
  const firstPresetUrl = 'http://127.0.0.1/offline/chat-one'
  const secondPresetUrl = 'http://127.0.0.1/offline/chat-two'
  const longPresetName = `Offline chat ${'工作区名称'.repeat(18)}`
  const request = vi.spyOn(api, 'get').mockRejectedValue(new Error('Offline'))
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  client.setQueryData(STATUS_QUERY_KEY, {
    chats: [
      { 'Offline chat one': firstPresetUrl },
      { [longPresetName]: secondPresetUrl },
    ],
  })
  const root = createRootRoute()
  const authenticated = createRoute({
    getParentRoute: () => root,
    id: '_authenticated',
  })
  const chat = Route.update({
    id: '/chat/$chatId',
    path: '/chat/$chatId',
    getParentRoute: () => authenticated,
  } as Parameters<typeof Route.update>[0])
  const dashboard = createRoute({
    getParentRoute: () => authenticated,
    path: '/dashboard',
  })
  const router = createRouter({
    routeTree: root.addChildren([authenticated.addChildren([chat, dashboard])]),
    history: createMemoryHistory({ initialEntries: ['/chat/0'] }),
  })

  try {
    await router.load()
    render(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    )
    const first = await screen.findByRole('region', {
      name: 'Offline chat one',
    })
    const frame = within(first).getByTitle('Chat preset: Offline chat one')
    expect(frame).toHaveAttribute('src', firstPresetUrl)
    expect(frame).toHaveAttribute('allow', 'camera; microphone')

    await act(() =>
      router.navigate({ to: '/chat/$chatId', params: { chatId: '1' } })
    )
    const second = await screen.findByRole('region', {
      name: longPresetName,
    })
    expect(
      within(second).getByTitle(`Chat preset: ${longPresetName}`)
    ).toHaveAttribute('src', secondPresetUrl)
    const heading = within(second).getByRole('heading', {
      name: longPresetName,
    })
    expect(heading).toHaveAttribute('title', longPresetName)
    expect(heading).toHaveClass('line-clamp-2', 'wrap-anywhere')
    expect(frame).not.toBeInTheDocument()

    await act(() =>
      router.navigate({ to: '/chat/$chatId', params: { chatId: '2' } })
    )
    const missing = await screen.findByRole('region', { name: 'Chat' })
    expect(within(missing).getByText('Chat preset not found')).toBeVisible()
    expect(
      within(missing).queryByTitle(/^Chat preset:/)
    ).not.toBeInTheDocument()
    await userEvent.click(
      within(missing).getByRole('button', { name: 'Return to dashboard' })
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/dashboard')
    )
    expect(request).not.toHaveBeenCalled()
  } finally {
    cleanup()
    client.clear()
  }
})
