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
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'

import { DirectionProvider } from '@/context/direction-provider'
import { setCookie, removeCookie } from '@/lib/cookies'
import { ROLE } from '@/lib/roles'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useAuthStore } from '@/stores/auth-store'

import { AuthenticatedLayout } from '../authenticated-layout'
import { PageFooterPortal } from '../page-footer'
import { SectionPageLayout } from '../section-page-layout'

afterEach(() => {
  useAuthStore.getState().auth.reset()
  for (const cookie of [
    'dir',
    'layout_collapsible',
    'layout_variant',
    'sidebar_state',
  ]) {
    removeCookie(cookie)
  }
  document.documentElement.removeAttribute('dir')
  vi.unstubAllGlobals()
})

function SubscriptionPage() {
  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>Subscription Management</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <section aria-label='Plans' />
        <PageFooterPortal>
          <button type='button'>Next page</button>
        </PageFooterPortal>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}

async function renderConsole() {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  useAuthStore
    .getState()
    .auth.setUser({ id: 1, username: 'alex', role: ROLE.ADMIN })
  const client = new QueryClient({
    defaultOptions: { queries: { enabled: false, gcTime: 0 } },
  })
  client.setQueryData(STATUS_QUERY_KEY, { system_name: 'Console Brand' })

  const root = createRootRoute()
  const consoleRoute = createRoute({
    getParentRoute: () => root,
    id: '_authenticated',
    component: AuthenticatedLayout,
  })
  const subscriptions = createRoute({
    getParentRoute: () => consoleRoute,
    path: '/subscriptions',
    component: SubscriptionPage,
  })
  const router = createRouter({
    routeTree: root.addChildren([consoleRoute.addChildren([subscriptions])]),
    history: createMemoryHistory({ initialEntries: ['/subscriptions'] }),
  })
  await router.load()
  render(
    <DirectionProvider>
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </DirectionProvider>
  )
  return userEvent.setup()
}

test('the authenticated route has one main landmark after the toolbar as the skip target', async () => {
  await renderConsole()

  const content = screen.getByRole('main')
  const skipLink = screen.getByRole('link', { name: 'Skip to Main' })
  const search = screen.getByRole('button', { name: 'Search' })

  expect(skipLink).toHaveAttribute('href', '#content')
  expect(content).toHaveAttribute('id', 'content')
  expect(content).toHaveAttribute('tabindex', '-1')
  expect(content).toAppearAfter(search)
  expect(content).not.toContainElement(search)
  expect(content).toContainElement(
    screen.getByRole('heading', { name: 'Subscription Management' })
  )
})

test('a short desktop viewport keeps the toolbar and page footer outside the scroll panes', async () => {
  vi.stubGlobal('innerHeight', 360)
  await renderConsole()

  const nav = screen.getByRole('navigation', { name: 'Sidebar' })
  const brand = screen.getByText('Console Brand')
  const toolbar = screen
    .getByRole('button', { name: 'Search' })
    .closest('header')
  const content = screen.getByRole('main')
  const plans = screen.getByRole('region', { name: 'Plans' })
  const title = screen.getByRole('heading', { name: 'Subscription Management' })
  const footer = screen.getByRole('button', { name: 'Next page' })

  expect(nav.closest('[data-slot=sidebar]')).toContainElement(brand)
  expect(nav.closest('[data-slot=sidebar]')).not.toContainElement(toolbar)
  expect(toolbar?.parentElement).toContainElement(content)
  expect(toolbar).toContainElement(
    screen.getByRole('button', { name: 'Notifications' })
  )
  expect(toolbar).toContainElement(
    screen.getByRole('button', { name: 'Account Actions' })
  )
  expect(content).toContainElement(title)
  expect(content).toContainElement(footer)
  expect(plans.parentElement).not.toContainElement(footer)
  expect(plans.parentElement).toHaveClass('min-h-0', 'overflow-auto')
  expect(nav).toHaveClass('min-h-0', 'overflow-auto')
  expect(nav.closest('[data-slot=sidebar-wrapper]')).toHaveClass(
    'h-dvh',
    'overflow-hidden'
  )
  expect(
    within(nav).getByRole('link', { name: 'Subscriptions' })
  ).toHaveAttribute('aria-current', 'page')
})

test('the toolbar can reopen a sidebar collapsed into full layout using the keyboard', async () => {
  setCookie('layout_collapsible', 'offcanvas')
  setCookie('layout_variant', 'inset')
  setCookie('sidebar_state', 'false')
  const user = await renderConsole()

  const toggle = screen.getByRole('button', {
    name: 'Toggle Sidebar',
    expanded: false,
  })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('navigation', { name: 'Sidebar' })).toBeNull()

  toggle.focus()
  await user.keyboard('{Enter}')
  const nav = screen.getByRole('navigation', { name: 'Sidebar' })
  expect(nav.closest('[data-slot=sidebar]')).toHaveAttribute(
    'data-variant',
    'inset'
  )
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(toggle).toHaveFocus()
  expect(within(nav).getByRole('link', { name: 'Subscriptions' })).toBeVisible()

  await user.keyboard('{Enter}')
  expect(screen.queryByRole('navigation', { name: 'Sidebar' })).toBeNull()
  expect(toggle).toHaveFocus()
})

test('the console toolbar opens CommandMenu outside the bounded workspace', async () => {
  const user = await renderConsole()
  const search = screen.getByRole('button', { name: 'Search' })
  await user.click(search)

  const dialog = await screen.findByRole('dialog', { name: 'Search' })
  expect(dialog.closest('[data-slot=sidebar-wrapper]')).toBeNull()
  expect(within(dialog).getByRole('combobox')).toHaveFocus()

  await user.keyboard('{Escape}')
  await waitFor(() => expect(search).toHaveFocus())
})

test('a fixed desktop sidebar stays available with a saved collapsed state', async () => {
  setCookie('layout_collapsible', 'none')
  setCookie('layout_variant', 'floating')
  setCookie('sidebar_state', 'false')
  await renderConsole()

  const nav = screen.getByRole('navigation', { name: 'Sidebar' })
  expect(nav.closest('[data-slot=sidebar]')).toHaveAttribute(
    'data-variant',
    'floating'
  )
  expect(within(nav).getByRole('link', { name: 'Subscriptions' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Toggle Sidebar' })).toBeNull()
})

test('a fixed desktop preference still uses a dismissible mobile drawer at the RTL leading edge', async () => {
  vi.stubGlobal('innerWidth', 390)
  vi.stubGlobal('innerHeight', 420)
  setCookie('layout_collapsible', 'none')
  setCookie('dir', 'rtl')
  const user = await renderConsole()

  const toggle = screen.getByRole('button', { name: 'Open navigation menu' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await user.click(toggle)

  const drawer = await screen.findByRole('dialog', { name: 'Sidebar' })
  expect(drawer).toHaveAttribute('data-side', 'right')
  expect(drawer).toHaveAttribute('dir', 'rtl')
  const nav = within(drawer).getByRole('navigation', { name: 'Sidebar' })
  expect(nav).toHaveClass('min-h-0', 'overflow-auto')
  expect(within(nav).getByRole('link', { name: 'Subscriptions' })).toBeVisible()

  const backdrop = document.querySelector<HTMLElement>(
    '[data-slot=sheet-overlay]'
  )
  expect(backdrop).toBeInTheDocument()
  if (!backdrop) throw new Error('Missing sidebar backdrop')
  await user.click(backdrop)

  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Sidebar' })).toBeNull()
  })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')

  toggle.focus()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('dialog', { name: 'Sidebar' })).toBeVisible()
  await user.keyboard('{Escape}')
  await waitFor(() => expect(toggle).toHaveFocus())
})
