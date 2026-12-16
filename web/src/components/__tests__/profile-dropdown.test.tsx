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
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'

import { ThemeCustomizationProvider } from '@/context/theme-customization-provider'
import { ROLE } from '@/lib/roles'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useAuthStore, type AuthUser } from '@/stores/auth-store'

import { ProfileDropdown } from '../profile-dropdown'

afterEach(() => {
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  localStorage.removeItem('newapi:theme:v1:mode')
  document.documentElement.classList.remove('light', 'dark')
  document.documentElement.style.removeProperty('color-scheme')
})

async function renderProfile(options?: {
  user?: Partial<AuthUser>
  sidebarModulesAdmin?: string
}) {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  useAuthStore.getState().auth.setUser({
    id: 47,
    username: 'alice',
    role: ROLE.USER,
    group: 'engineering',
    ...options?.user,
  })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { enabled: false } },
  })
  queryClient.setQueryData(STATUS_QUERY_KEY, {
    SidebarModulesAdmin: options?.sidebarModulesAdmin,
  })
  onTestFinished(() => queryClient.clear())

  const rootRoute = createRootRoute({
    component: () => (
      <QueryClientProvider client={queryClient}>
        <ThemeCustomizationProvider>
          <ProfileDropdown />
          <Outlet />
        </ThemeCustomizationProvider>
      </QueryClientProvider>
    ),
  })
  const profileRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/profile',
  })
  const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/' })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, profileRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  render(<RouterProvider router={router} />)
  return router
}

test('shows account identity and keeps long names within the menu on narrow screens', async () => {
  const username = 'long_unbroken_account_name_'.repeat(6)
  const group = 'long_unbroken_group_'.repeat(5)
  await renderProfile({ user: { username, group } })
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Account Actions' }))

  const menu = await screen.findByRole('menu')
  expect(menu).toHaveClass(
    'min-w-0',
    'max-w-[min(var(--available-width,100vw),calc(100vw-1rem))]'
  )
  expect(within(menu).getByText(username)).toHaveClass(
    'line-clamp-2',
    'wrap-anywhere'
  )
  expect(within(menu).getByText(username)).toHaveAttribute('title', username)
  expect(within(menu).getByText(group)).toHaveClass('truncate')
  expect(within(menu).getByText('User ID')).toBeVisible()
  expect(within(menu).getByText('47')).toBeVisible()
  expect(within(menu).getByText('User', { exact: true })).toBeVisible()
  expect(within(menu).getByRole('menuitem', { name: 'Profile' })).toHaveClass(
    'min-h-11'
  )
})

test.each([
  { role: ROLE.USER, settingsVisible: false },
  { role: ROLE.ADMIN, settingsVisible: false },
  { role: ROLE.SUPER_ADMIN, settingsVisible: true },
])(
  'keeps the account destinations scoped to role $role',
  async ({ role, settingsVisible }) => {
    await renderProfile({ user: { role, display_name: 'Alice Chen' } })
    await userEvent.click(
      screen.getByRole('button', { name: 'Account Actions' })
    )

    const menu = within(await screen.findByRole('menu'))
    expect(menu.getByText('Alice Chen')).toBeVisible()
    expect(menu.getByRole('menuitem', { name: 'Profile' })).toBeVisible()
    expect(menu.getByRole('menuitem', { name: 'Wallet' })).toBeVisible()
    expect(menu.getByRole('menuitem', { name: /Toggle theme/ })).toBeVisible()
    expect(
      menu.getByRole('menuitem', { name: 'Security & Access' })
    ).toBeVisible()
    expect(
      Boolean(menu.queryByRole('menuitem', { name: 'System Settings' }))
    ).toBe(settingsVisible)
  }
)

test('switches themes from the row immediately below System Settings', async () => {
  await renderProfile({ user: { role: ROLE.SUPER_ADMIN } })
  const user = userEvent.setup()
  const trigger = screen.getByRole('button', { name: 'Account Actions' })
  await user.click(trigger)

  const menu = within(await screen.findByRole('menu'))
  const settings = menu.getByRole('menuitem', { name: 'System Settings' })
  const toggle = menu.getByRole('menuitem', { name: 'Toggle theme' })
  expect(toggle).toHaveAccessibleDescription('Light')
  const items = menu.getAllByRole('menuitem')
  expect(items[items.indexOf(settings) + 1]).toBe(toggle)

  toggle.focus()
  await user.keyboard('{Enter}')

  expect(document.documentElement).toHaveClass('dark')
  expect(localStorage.getItem('newapi:theme:v1:mode')).toBe('dark')
  await waitFor(() => expect(trigger).toHaveFocus())
  await user.click(trigger)
  const toggleBack = await screen.findByRole('menuitem', {
    name: 'Toggle theme',
  })
  expect(toggleBack).toHaveAccessibleDescription('Dark')
  await user.click(toggleBack)
  expect(document.documentElement).toHaveClass('light')
  expect(localStorage.getItem('newapi:theme:v1:mode')).toBe('light')
})

test('honors both module visibility layers without hiding Profile or Sign out', async () => {
  await renderProfile({
    sidebarModulesAdmin: JSON.stringify({
      personal: { enabled: true, topup: false },
    }),
    user: {
      sidebar_modules: JSON.stringify({
        personal: { enabled: true, security: false },
      }),
    },
  })
  await userEvent.click(screen.getByRole('button', { name: 'Account Actions' }))

  const menu = within(await screen.findByRole('menu'))
  expect(
    menu.queryByRole('menuitem', { name: 'Wallet' })
  ).not.toBeInTheDocument()
  expect(
    menu.queryByRole('menuitem', { name: 'Security & Access' })
  ).not.toBeInTheDocument()
  expect(menu.getByRole('menuitem', { name: 'Profile' })).toBeVisible()
  expect(menu.getByRole('menuitem', { name: 'Sign out' })).toBeVisible()
})

test('supports keyboard opening and restores avatar focus on Escape', async () => {
  await renderProfile()
  const user = userEvent.setup()
  const trigger = screen.getByRole('button', { name: 'Account Actions' })
  trigger.focus()
  await user.keyboard('{ArrowDown}')

  const menu = await screen.findByRole('menu')
  const profileItem = within(menu).getByRole('menuitem', { name: 'Profile' })
  await waitFor(() => expect(profileItem).toHaveFocus())
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await user.keyboard('{Escape}')

  await waitFor(() => expect(trigger).toHaveFocus())
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
})

test('opens the existing Profile destination', async () => {
  const router = await renderProfile()
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Account Actions' }))
  await user.click(await screen.findByRole('menuitem', { name: 'Profile' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/profile'))
})

test('waits for the menu to close before confirming sign out and returns focus after Cancel', async () => {
  const router = await renderProfile()
  const user = userEvent.setup()
  const trigger = screen.getByRole('button', { name: 'Account Actions' })
  await user.click(trigger)
  const menu = await screen.findByRole('menu')
  let finishMenuExit: (() => void) | undefined
  const exit = new Promise<void>((resolve) => {
    finishMenuExit = resolve
  })
  const getExitAnimations = vi.fn(() => [{ finished: exit }])
  Object.defineProperty(menu, 'getAnimations', {
    value: () => (menu.hasAttribute('data-closed') ? getExitAnimations() : []),
  })

  await user.click(within(menu).getByRole('menuitem', { name: 'Sign out' }))
  await waitFor(() => expect(getExitAnimations).toHaveBeenCalled())
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

  await act(async () => finishMenuExit?.())
  const dialog = await screen.findByRole('alertdialog', { name: 'Sign out' })
  await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

  await waitFor(() => expect(trigger).toHaveFocus())
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  expect(useAuthStore.getState().auth.user?.id).toBe(47)
  expect(router.state.location.pathname).toBe('/')
})
