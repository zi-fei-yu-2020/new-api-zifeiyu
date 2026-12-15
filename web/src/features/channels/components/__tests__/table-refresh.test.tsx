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
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { afterEach, assert, beforeEach, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'

import type { Channel } from '../../types'
import { ChannelsProvider, useChannels } from '../channels-provider'
import { ChannelsTable } from '../channels-table'
import { ChannelTestDialog } from '../dialogs/channel-test-dialog'

const i18n = createInstance()
await i18n.init({
  lng: 'en',
  resources: { en: { translation: {} } },
  nsSeparator: false,
  initAsync: false,
})
const clients: QueryClient[] = []

function channel(name: string): Channel {
  return {
    id: 3,
    type: 1,
    key: '',
    status: 1,
    name,
    created_time: 0,
    test_time: 0,
    response_time: 0,
    other: '',
    balance: 0,
    balance_updated_time: 0,
    models: 'gpt-4o',
    group: 'vip',
    used_quota: 0,
    other_info: '',
    remark: '',
    max_input_tokens: 0,
    channel_info: {
      is_multi_key: false,
      multi_key_size: 0,
      multi_key_polling_index: 0,
      multi_key_mode: 'random',
    },
    settings: '{}',
  }
}

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  clients.splice(0).forEach((client) => client.clear())
  vi.restoreAllMocks()
})

function ChannelDiagnostics() {
  const { open, setOpen } = useChannels()
  return (
    <ChannelTestDialog
      open={open === 'test-channel'}
      onOpenChange={(value) => {
        if (!value) setOpen(null)
      }}
    />
  )
}

async function renderChannelsPage(
  searchGate: () => Promise<void>,
  items: Channel[] = [channel('prod')]
) {
  const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/api/channel/search') {
      await searchGate()
      return {
        data: {
          success: true,
          data: { items, total: items.length, type_counts: {} },
        },
      }
    }
    return { data: { success: true, data: ['vip'] } }
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  clients.push(client)
  const root = createRootRoute()
  const auth = createRoute({ getParentRoute: () => root, id: '_authenticated' })
  const channelsRoute = createRoute({
    getParentRoute: () => auth,
    path: 'channels/',
    component: () => (
      <ChannelsProvider>
        <ChannelsTable />
        <ChannelDiagnostics />
      </ChannelsProvider>
    ),
  })
  const initialEntry =
    '/channels/?filter=prod&group=%5B%22vip%22%5D&status=%5B%22enabled%22%5D&model=gpt-4o'
  const router = createRouter({
    routeTree: root.addChildren([auth.addChildren([channelsRoute])]),
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  })
  await router.load()
  render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </I18nextProvider>
  )
  expect((await screen.findAllByText('prod')).length).toBeGreaterThan(0)
  return get
}

it('refetches the channel list with the current filters and marks Refresh busy while it runs', async () => {
  let gate = Promise.resolve()
  const get = await renderChannelsPage(() => gate)
  const searchCalls = () =>
    get.mock.calls.filter(([url]) => url === '/api/channel/search')
  const refresh = screen.getByRole('button', { name: 'Refresh' })
  expect(searchCalls()).toHaveLength(1)
  expect(refresh).toHaveAttribute('aria-busy', 'false')

  let release!: () => void
  gate = new Promise((resolve) => {
    release = resolve
  })
  refresh.focus()
  await userEvent.setup().keyboard('{Enter}')

  await waitFor(() => expect(searchCalls()).toHaveLength(2))
  expect(searchCalls()[1][1]?.params).toEqual(searchCalls()[0][1]?.params)
  expect(refresh).toHaveAttribute('aria-busy', 'true')
  release()
  await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'))
})

it('preserves enabled, manually disabled and automatically disabled card surfaces', async () => {
  await renderChannelsPage(
    () => Promise.resolve(),
    [
      channel('prod'),
      { ...channel('manual'), id: 4, status: 2 },
      { ...channel('automatic'), id: 5, status: 3 },
    ]
  )

  const enabled = screen
    .getByText('prod')
    .closest('[data-slot="data-table-card"]')
  const manual = screen
    .getByText('manual')
    .closest<HTMLElement>('[data-slot="data-table-card"]')
  assert(manual)
  const automatic = screen
    .getByText('automatic')
    .closest('[data-slot="data-table-card"]')
  expect(enabled).toHaveClass('channel-row')
  expect(manual).toHaveClass('channel-row', 'channel-manual-disabled')
  const manualDiagnostics = within(manual).getByRole('group', {
    name: 'Response',
  })
  expect(within(manual).getByText('Disabled')).toBeVisible()
  expect(within(manualDiagnostics).getByText('Not tested')).toBeVisible()
  expect(automatic).toHaveClass(
    'channel-row',
    'channel-auto-disabled',
    'border-dashed'
  )
})

it('keeps mobile search and channel actions available when switching views', async () => {
  const matchMedia = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    ...matchMedia(query),
    matches: query === '(max-width: 640px)',
  }))
  const user = userEvent.setup()
  const name = 'production-channel-with-a-long-name'
  const get = await renderChannelsPage(
    () => Promise.resolve(),
    [channel('prod'), { ...channel(name), id: 4, response_time: 325 }]
  )

  const card = screen
    .getByText(name)
    .closest<HTMLElement>('[data-slot="data-table-card"]')
  assert(card, 'Expected the channel name to be inside its mobile card')
  const diagnostics = within(card).getByRole('group', { name: 'Response' })
  expect(within(diagnostics).getByText('325ms')).toBeVisible()
  const lastTestedLabel = within(diagnostics).getByText('Last Tested')
  expect(lastTestedLabel).toBeVisible()
  expect(lastTestedLabel).toHaveClass('text-xs', 'leading-normal')
  expect(within(card).getByText('Enabled')).toBeVisible()
  expect(within(card).getByText('OpenAI', { selector: 'span' })).toBeVisible()
  expect(within(card).getByText('Used:')).toBeVisible()
  expect(within(card).getByText('Remaining:')).toBeVisible()
  const quickTest = within(card).getByRole('button', {
    name: 'Test Connection',
  })
  expect(quickTest).toHaveTextContent('Test Connection')
  const menu = within(card).getByRole('button', { name: 'Open menu' })
  await user.click(menu)
  expect(
    screen.getByRole('menuitem', { name: 'Test Channel Connection' })
  ).toBeVisible()
  expect(screen.getByRole('menuitem', { name: 'Disable' })).toBeVisible()
  await user.keyboard('{Escape}')
  const cardView = screen.getByRole('button', { name: 'Card view' })
  expect(cardView).toHaveAttribute('aria-pressed', 'true')

  const filterToggle = screen.getByRole('button', { name: 'Filter' })
  expect(filterToggle).toHaveAttribute('aria-expanded', 'false')
  await user.click(filterToggle)
  expect(filterToggle).toHaveAttribute('aria-expanded', 'true')
  expect(
    screen.queryByRole('group', { name: 'Density' })
  ).not.toBeInTheDocument()
  const modelFilter = screen.getByPlaceholderText('Filter by model...')
  expect(modelFilter).toHaveValue('gpt-4o')
  await user.click(screen.getByRole('button', { name: 'Table view' }))
  const table = screen.getByRole('table')
  expect(within(table).getByText(name)).toBeVisible()
  const surface = modelFilter.closest('[data-slot=data-table-surface]')
  expect(surface).toContainElement(table)
  expect(surface).toContainElement(
    screen.getByRole('navigation', { name: 'Page' })
  )

  await user.click(cardView)
  expect(cardView).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByPlaceholderText('Filter by model...')).toHaveValue(
    'gpt-4o'
  )
  expect(
    screen.getByText(name).closest('[data-slot="data-table-card"]')
  ).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Hide' }))
  expect(screen.queryByText(name)).not.toBeInTheDocument()
  expect(screen.getByText('325ms')).toBeVisible()

  const maskedCard = screen
    .getByText('325ms')
    .closest<HTMLElement>('[data-slot="data-table-card"]')
  assert(maskedCard)
  await user.click(
    within(maskedCard).getByRole('button', { name: 'Test Connection' })
  )
  expect(
    get.mock.calls
      .filter(([url]) => url.startsWith('/api/channel/test/'))
      .map(([url]) => url)
  ).toEqual(['/api/channel/test/4'])
})

it('constrains the card grid and its pagination to the channel region', async () => {
  await renderChannelsPage(
    () => Promise.resolve(),
    Array.from({ length: 20 }, (_, index) => ({
      ...channel(`prod ${index + 1}`),
      id: index + 1,
    })).map((item, index) => (index === 0 ? { ...item, name: 'prod' } : item))
  )
  const region = screen.getByRole('region', { name: 'Channels' })
  expect(region).toHaveClass('flex', 'flex-col', 'h-full', 'min-h-0')
  const surface = region.querySelector('[data-slot="data-table-surface"]')
  const grid = screen.getByText('prod 20').closest('.channel-card-grid')
  expect(grid?.parentElement).toHaveClass(
    'overflow-y-auto',
    'min-h-0',
    'flex-1'
  )
  expect(surface).toContainElement(
    within(region).getByRole('navigation', { name: 'Page' })
  )
  expect(grid).not.toContainElement(
    within(region).getByRole('navigation', { name: 'Page' })
  )
})

it('keeps response and last test beside status, with the detailed diagnostic in the pinned actions', async () => {
  localStorage.setItem('channels:view-mode', 'table')
  const get = await renderChannelsPage(
    () => Promise.resolve(),
    [{ ...channel('prod'), models: 'gpt-4o', response_time: 0 }]
  )
  const table = screen.getByRole('table')
  const headings = within(table).getAllByRole('columnheader')
  const statusIndex = headings.indexOf(
    within(table).getByRole('columnheader', { name: /^Status/ })
  )
  expect(headings[statusIndex + 1]).toHaveAttribute(
    'data-column-id',
    'response_time'
  )
  expect(headings[statusIndex + 2]).toHaveAttribute(
    'data-column-id',
    'test_time'
  )
  expect(within(table).getByText('Not tested')).toBeVisible()

  const diagnostic = within(table).getByRole('button', {
    name: 'Test Channel Connection',
  })
  expect(diagnostic.closest('td')).toHaveClass('sticky', 'right-0')
  const user = userEvent.setup()
  diagnostic.focus()
  await user.keyboard('{Enter}')
  const dialog = await screen.findByRole('dialog', {
    name: /Test Channel Connection.*prod/,
  })
  expect(within(dialog).getByText('gpt-4o')).toBeVisible()
  expect(
    get.mock.calls.some(([url]) => url.startsWith('/api/channel/test/'))
  ).toBe(false)
})
