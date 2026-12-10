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
  createRoute,
  createRootRoute,
  Outlet,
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
import i18n from 'i18next'
import { afterEach, expect, test, vi } from 'vitest'

import { SearchProvider } from '@/context/search-provider'
import { api } from '@/lib/api'
import { ROLE } from '@/lib/roles'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useAuthStore } from '@/stores/auth-store'

import { CommandMenu } from '../command-menu'
import { Search } from '../search'

const adminEntries = ['Channels', 'Models', 'Users', 'Redemption Codes']
const superAdminEntries = [
  'System Info',
  'Plugins',
  'Request processing',
  'System Settings',
]
const accountHistoryKey = 'newapi:command-menu:recent:v1:1'

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('en')
  i18n.removeResourceBundle('zh', 'translation')
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  window.localStorage.clear()
})

async function renderLauncher(role: number, sidebarModulesAdmin = '') {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  useAuthStore.getState().auth.setUser({ id: 1, username: 'alice', role })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  client.setQueryData(STATUS_QUERY_KEY, {
    SidebarModulesAdmin: sidebarModulesAdmin,
  })
  const rootRoute = createRootRoute({
    component: () => (
      <SearchProvider>
        <Search />
        <CommandMenu />
        <Outlet />
      </SearchProvider>
    ),
  })
  const routeTree = rootRoute.addChildren(
    [
      '/dashboard/overview',
      '/keys',
      '/profile',
      '/wallet',
      '/channels',
      '/system-settings/site/notice',
    ].map((path) => createRoute({ getParentRoute: () => rootRoute, path }))
  )
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/dashboard/overview'] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return { client, router, user: userEvent.setup() }
}

async function searchEntriesFor(role: number, sidebarModulesAdmin = '') {
  const { user } = await renderLauncher(role, sidebarModulesAdmin)
  await user.click(screen.getByRole('button', { name: 'Search' }))
  const options = await screen.findAllByRole('option')
  return options.map((option) => option.textContent)
}

test('regular users only find their own console pages in search', async () => {
  const entries = await searchEntriesFor(ROLE.USER)

  expect(entries).toEqual(
    expect.arrayContaining(['API Keys', 'Usage Logs', 'Wallet', 'Profile'])
  )
  for (const entry of [...adminEntries, ...superAdminEntries]) {
    expect(entries).not.toContain(entry)
  }
})

test('admins find admin pages in search but not super admin pages', async () => {
  const entries = await searchEntriesFor(ROLE.ADMIN)

  expect(entries).toEqual(expect.arrayContaining(adminEntries))
  for (const entry of superAdminEntries) {
    expect(entries).not.toContain(entry)
  }
})

test('super admins find Request processing right after Plugins', async () => {
  const entries = await searchEntriesFor(ROLE.SUPER_ADMIN)

  expect(entries).toEqual(expect.arrayContaining(superAdminEntries))
  expect(entries.indexOf('Request processing')).toBe(
    entries.indexOf('Plugins') + 1
  )
})

test('pages hidden in the sidebar settings stay out of search', async () => {
  const entries = await searchEntriesFor(
    ROLE.USER,
    JSON.stringify({ personal: { enabled: true, topup: false } })
  )

  expect(entries).not.toContain('Wallet')
  expect(entries).toContain('Profile')
})

test('hidden System Settings also removes its child destinations for a super admin', async () => {
  const entries = await searchEntriesFor(
    ROLE.SUPER_ADMIN,
    JSON.stringify({ admin: { enabled: true, setting: false } })
  )

  expect(entries).not.toContain('System Settings')
  expect(
    screen.queryByRole('option', { name: /System Notice/ })
  ).not.toBeInTheDocument()
  expect(entries).toContain('Channels')
})

test('closes from the visible Close button and returns focus to the launcher', async () => {
  const { user } = await renderLauncher(ROLE.USER)
  const trigger = screen.getByRole('button', { name: 'Search' })
  await user.click(trigger)
  await user.click(screen.getByRole('button', { name: 'Close' }))

  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  )
  await waitFor(() => expect(trigger).toHaveFocus())
})

test('reserves horizontal space for the dialog body at both breakpoints', async () => {
  const { user } = await renderLauncher(ROLE.USER)
  await user.click(screen.getByRole('button', { name: 'Search' }))

  const dialog = screen.getByRole('dialog', { name: 'Search' })
  expect(dialog).toHaveClass('px-1', 'sm:px-1')
  expect(within(dialog).getByRole('listbox')).toHaveClass(
    'min-h-0',
    'overflow-y-auto',
    'overscroll-contain'
  )
})

test('finds a settings child by its translated title, parent or workspace without a separate request', async () => {
  const request = vi
    .spyOn(api, 'get')
    .mockRejectedValue(new Error('Unexpected request'))
  i18n.addResourceBundle('zh', 'translation', {
    Search: '搜索',
    'System Settings': '系统设置',
    'System Administration': '系统管理',
    'Site & Branding': '站点品牌',
    'System Notice': '站点公告',
  })
  await i18n.changeLanguage('zh')
  const { router, user } = await renderLauncher(ROLE.SUPER_ADMIN)
  await user.click(screen.getByRole('button', { name: '搜索' }))
  expect(screen.getByRole('dialog', { name: '搜索' })).toBeVisible()
  const input = screen.getByRole('combobox', { name: '搜索' })

  for (const query of [
    '站点品牌',
    '系统设置',
    '站点品牌 站点公告',
    '站点公告',
  ]) {
    await user.clear(input)
    await user.type(input, query)
    expect(screen.getByRole('option', { name: /站点公告/ })).toBeVisible()
  }

  await user.keyboard('{Enter}')
  await waitFor(() =>
    expect(router.state.location.pathname).toBe('/system-settings/site/notice')
  )
  expect(request).not.toHaveBeenCalled()
})

test.each(['Control', 'Meta'])(
  '%s+K opens focused search, Escape closes it, and arrows select a destination',
  async (modifier) => {
    const { router, user } = await renderLauncher(ROLE.USER)
    const trigger = screen.getByRole('button', { name: 'Search' })
    trigger.focus()
    const shortcut = `{${modifier}>}k{/${modifier}}`

    await user.keyboard(shortcut)
    const input = screen.getByRole('combobox', { name: 'Search' })
    await waitFor(() => expect(input).toHaveFocus())
    await user.type(input, 'unlisted destination')
    expect(screen.getByText('No results found.')).toBeVisible()
    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    )
    await waitFor(() => expect(trigger).toHaveFocus())

    await user.keyboard(shortcut)
    const reopened = screen.getByRole('combobox', { name: 'Search' })
    await waitFor(() => expect(reopened).toHaveFocus())
    expect(reopened).toHaveValue('')
    await user.type(reopened, 'Personal')
    expect(screen.getByRole('option', { name: 'Wallet' })).toBeVisible()
    const [first, second] = screen.getAllByRole('option')
    await user.keyboard('{Home}')
    expect(first).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{ArrowDown}')
    expect(second).toHaveAttribute('aria-selected', 'true')
    await user.clear(reopened)
    await user.type(reopened, 'Profile')
    expect(
      screen.getByRole('option', { name: 'Profile', selected: true })
    ).toBeVisible()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(router.state.location.pathname).toBe('/profile'))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    )
  }
)

test('quickly reopening after selecting a page starts a fresh search during the exit animation', async () => {
  const { router, user } = await renderLauncher(ROLE.USER)
  const trigger = screen.getByRole('button', { name: 'Search' })
  trigger.focus()
  const shortcut = '{Control>}k{/Control}'
  await user.keyboard(shortcut)
  const dialog = screen.getByRole('dialog', { name: 'Search' })
  const input = within(dialog).getByRole('combobox', { name: 'Search' })
  await user.type(input, 'API Keys')

  let finishExit!: () => void
  const exit = new Promise<void>((resolve) => {
    finishExit = resolve
  })
  Object.defineProperty(dialog, 'getAnimations', {
    value: () =>
      dialog.hasAttribute('data-closed') ? [{ finished: exit }] : [],
  })

  try {
    await user.click(within(dialog).getByRole('option', { name: 'API Keys' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/keys'))
    expect(dialog).toBeInTheDocument()
    expect(dialog).toHaveAttribute('data-closed')
    expect(localStorage.getItem(accountHistoryKey)).toBe('["/keys"]')

    await user.keyboard(shortcut)
    const reopened = screen.getByRole('combobox', { name: 'Search' })
    expect(reopened).toHaveValue('')
    await waitFor(() => expect(reopened).toHaveFocus())
    const recent = screen.getByRole('group', { name: 'Recent pages' })
    expect(
      within(recent).getByRole('option', { name: 'API Keys', selected: true })
    ).toBeVisible()

    await user.keyboard('{Escape}')
  } finally {
    await act(async () => finishExit())
  }
  await waitFor(() => expect(trigger).toHaveFocus())
})

test('shows selected pages once on reopen and keeps each account’s history separate', async () => {
  const { router, user } = await renderLauncher(ROLE.USER)
  const trigger = screen.getByRole('button', { name: 'Search' })
  await user.click(trigger)
  const input = screen.getByRole('combobox', { name: 'Search' })
  await user.type(input, 'Personal Profile')
  await user.keyboard('{Escape}')
  await waitFor(() => expect(trigger).toHaveFocus())
  expect(localStorage.getItem(accountHistoryKey)).toBeNull()

  await user.click(trigger)
  await user.click(screen.getByRole('option', { name: 'Profile' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/profile'))
  expect(localStorage.getItem(accountHistoryKey)).toBe('["/profile"]')

  await user.click(trigger)
  const recent = screen.getByRole('group', { name: 'Recent pages' })
  expect(within(recent).getByRole('option', { name: 'Profile' })).toBeVisible()
  expect(screen.getAllByRole('option', { name: 'Profile' })).toHaveLength(1)
  await user.type(
    screen.getByRole('combobox', { name: 'Search' }),
    'Personal Profile'
  )
  expect(recent).not.toBeInTheDocument()
  expect(screen.getAllByRole('option', { name: 'Profile' })).toHaveLength(1)

  act(() =>
    useAuthStore
      .getState()
      .auth.setUser({ id: 2, username: 'bob', role: ROLE.USER })
  )
  expect(
    screen.queryByRole('group', { name: 'Recent pages' })
  ).not.toBeInTheDocument()
  await user.click(screen.getByRole('option', { name: 'Wallet' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/wallet'))

  await user.click(trigger)
  expect(
    within(screen.getByRole('group', { name: 'Recent pages' })).getByRole(
      'option'
    )
  ).toHaveTextContent('Wallet')
  act(() =>
    useAuthStore
      .getState()
      .auth.setUser({ id: 1, username: 'alice', role: ROLE.USER })
  )
  expect(
    within(screen.getByRole('group', { name: 'Recent pages' })).getByRole(
      'option'
    )
  ).toHaveTextContent('Profile')
})

test.each(['role', 'sidebar configuration'])(
  'removes a recorded destination from recents and search after a %s change',
  async (restriction) => {
    const { client, router, user } = await renderLauncher(ROLE.ADMIN)
    const trigger = screen.getByRole('button', { name: 'Search' })
    await user.click(trigger)
    await user.click(screen.getByRole('option', { name: 'Channels' }))
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/channels')
    )
    await user.click(trigger)
    expect(
      within(screen.getByRole('group', { name: 'Recent pages' })).getByRole(
        'option',
        { name: 'Channels' }
      )
    ).toBeVisible()

    act(() => {
      if (restriction === 'role') {
        useAuthStore
          .getState()
          .auth.setUser({ id: 1, username: 'alice', role: ROLE.USER })
      } else {
        client.setQueryData(STATUS_QUERY_KEY, {
          SidebarModulesAdmin: JSON.stringify({
            admin: { enabled: true, channel: false },
          }),
        })
      }
    })
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Recent pages' })
      ).not.toBeInTheDocument()
    )
    await user.type(
      screen.getByRole('combobox', { name: 'Search' }),
      'Channels'
    )
    expect(
      screen.queryByRole('option', { name: 'Channels' })
    ).not.toBeInTheDocument()
    expect(screen.getByText('No results found.')).toBeVisible()
  }
)

test('keeps four unique allowed paths and drops non-page values when saving a selection', async () => {
  const { router, user } = await renderLauncher(ROLE.USER)
  localStorage.setItem(
    accountHistoryKey,
    JSON.stringify([
      '/profile?api_key=example',
      '/wallet#history',
      'https://example.test/profile',
      '/chat/private-preset',
      '/keys',
      '/playground',
      '/keys',
      '/usage-logs/common',
      '/wallet',
      { url: '/profile' },
    ])
  )
  await user.click(screen.getByRole('button', { name: 'Search' }))
  const recent = screen.getByRole('group', { name: 'Recent pages' })
  expect(
    within(recent)
      .getAllByRole('option')
      .map((option) => option.textContent)
  ).toEqual(['API Keys', 'Playground', 'Usage Logs', 'Wallet'])

  await user.click(screen.getByRole('option', { name: 'Profile' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/profile'))
  expect(JSON.parse(localStorage.getItem(accountHistoryKey) ?? 'null')).toEqual(
    ['/profile', '/keys', '/playground', '/usage-logs/common']
  )
})

test.each(['invalid JSON', 'unavailable storage'])(
  'still navigates with %s',
  async (failure) => {
    const { router, user } = await renderLauncher(ROLE.USER)
    const getStorage =
      failure === 'unavailable storage'
        ? vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
            throw new DOMException('Storage unavailable', 'SecurityError')
          })
        : undefined
    if (!getStorage) localStorage.setItem(accountHistoryKey, '{')
    try {
      await user.click(screen.getByRole('button', { name: 'Search' }))
      expect(
        screen.queryByRole('group', { name: 'Recent pages' })
      ).not.toBeInTheDocument()
      await user.click(screen.getByRole('option', { name: 'Profile' }))
      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/profile')
      )
    } finally {
      getStorage?.mockRestore()
    }
  }
)
