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
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BookOpen } from 'lucide-react'
import type { ReactNode } from 'react'
import { compile } from 'tailwindcss'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'

import { Sidebar, SidebarProvider } from '@/components/ui/sidebar'
import { STATUS_QUERY_KEY } from '@/lib/status-query'

import { Header } from '../header'
import { NavGroup } from '../nav-group'
import { PublicHeader } from '../public-header'
import { TopNav } from '../top-nav'

afterEach(() => vi.unstubAllGlobals())

async function renderReferencePage(header: ReactNode) {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const rootRoute = createRootRoute({
    component: () => (
      <>
        {header}
        <Outlet />
      </>
    ),
  })
  const referenceRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/docs/reference',
  })
  const docsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/docs',
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([docsRoute, referenceRoute]),
    history: createMemoryHistory({ initialEntries: ['/docs/reference'] }),
  })
  await router.load()
  return render(<RouterProvider router={router} />)
}

test('the console navigation keeps its current page and focus as the link row switches modes', async () => {
  const observed: Element[] = []
  let resize: () => void = () => {}
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback
      }

      observe(element: Element) {
        observed.push(element)
      }

      disconnect() {}
    }
  )
  const user = userEvent.setup()
  const links = [
    { title: 'Accueil', href: '/' },
    { title: 'Console', href: '/dashboard' },
    { title: 'Catalogue des modèles disponibles', href: '/pricing' },
    { title: 'Classements', href: '/rankings' },
    { title: 'Documentation', href: '/docs' },
    { title: 'Référence', href: '/docs/reference' },
    {
      title: 'Documentation du fournisseur',
      href: 'https://docs.example.test',
      external: true,
    },
  ]
  await renderReferencePage(
    <Header>
      <Header.Center>
        <TopNav links={links} />
      </Header.Center>
      <Header.Right>
        <button type='button'>Search</button>
      </Header.Right>
    </Header>
  )

  expect(observed).toHaveLength(2)
  const resizeNavigation = resize
  let availableWidth = 720
  let linksWidth = 660
  vi.spyOn(observed[0], 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 0, availableWidth, 48)
  )
  vi.spyOn(observed[1], 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 0, linksWidth, 48)
  )
  act(() => resizeNavigation())

  const inlineNav = screen.getByRole('navigation', {
    name: 'Primary navigation',
  })
  expect(within(inlineNav).getAllByRole('link')).toHaveLength(links.length)
  const current = within(inlineNav).getByRole('link', { name: 'Référence' })
  expect(within(inlineNav).getAllByRole('link', { current: 'page' })).toEqual([
    current,
  ])
  expect(
    screen.queryByRole('button', { name: 'Toggle navigation menu' })
  ).toBeNull()
  current.focus()

  linksWidth = 740
  act(() => resizeNavigation())
  expect(
    screen.queryByRole('navigation', { name: 'Primary navigation' })
  ).toBeNull()

  const toggle = screen.getByRole('button', { name: 'Toggle navigation menu' })
  expect(toggle).toHaveFocus()
  await user.keyboard('{Enter}')
  const menu = await screen.findByRole('menu')
  expect(within(menu).getAllByRole('menuitem')).toHaveLength(links.length)
  expect(
    within(menu).getByRole('menuitem', { current: 'page' })
  ).toHaveTextContent('Référence')
  const external = within(menu).getByRole('menuitem', {
    name: 'Documentation du fournisseur',
  })
  expect(external).toHaveAttribute('href', 'https://docs.example.test')
  expect(external).toHaveAttribute('target', '_blank')
  expect(external).toHaveAttribute('rel', 'noopener noreferrer')
  await user.keyboard('{Escape}')
  expect(toggle).toHaveFocus()

  availableWidth = 780
  act(() => resizeNavigation())
  expect(
    screen.getByRole('navigation', { name: 'Primary navigation' })
  ).toBeVisible()
  expect(current).toHaveFocus()
  expect(screen.getByRole('button', { name: 'Search' })).toBeVisible()
})

test('the compact console navigation shows the current section on a subpage', async () => {
  const user = userEvent.setup()
  await renderReferencePage(
    <TopNav
      links={[
        { title: 'Home', href: '/' },
        { title: 'Docs', href: '/docs' },
        { title: 'Readme', href: '/docs/readme' },
      ]}
    />
  )

  const trigger = screen.getByRole('button', { name: 'Toggle navigation menu' })
  expect(trigger).toHaveTextContent('Docs')
  trigger.focus()
  await user.keyboard('{Enter}')
  const menu = await screen.findByRole('menu')
  expect(
    within(menu).getByRole('menuitem', { current: 'page' })
  ).toHaveTextContent('Docs')
})

test('the public menu exposes the current section only while the mobile menu is open', async () => {
  const queries = new QueryClient({
    defaultOptions: { queries: { enabled: false } },
  })
  queries.setQueryData(STATUS_QUERY_KEY, {})
  const user = userEvent.setup()
  await renderReferencePage(
    <QueryClientProvider client={queries}>
      <PublicHeader showLanguageSwitcher={false} showNotifications={false} />
    </QueryClientProvider>
  )

  const toggle = screen.getByRole('button', { name: 'Toggle navigation menu' })
  expect(screen.queryByRole('dialog')).toBeNull()

  toggle.focus()
  await user.keyboard('{Enter}')

  const openMenu = await screen.findByRole('dialog', {
    name: 'Primary navigation',
  })
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(toggle).toHaveAttribute('aria-controls', openMenu.id)
  const docs = within(openMenu).getByRole('link', { name: 'Docs' })
  expect(docs).toHaveAttribute('aria-current', 'page')
  const scroller = docs.closest('[class~="overflow-y-auto"]')
  expect(scroller).toHaveClass('min-h-0', 'overscroll-contain')
  expect(scroller).not.toContainElement(
    within(openMenu).getByRole('button', { name: 'Sign in' })
  )

  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(toggle).toHaveFocus()

  await user.keyboard('{Enter}')
  const reopened = await screen.findByRole('dialog', {
    name: 'Primary navigation',
  })
  await user.click(within(reopened).getByRole('link', { name: 'Docs' }))
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('dialog')).toBeNull()
  queries.clear()
})

test('canceling a sign-in prompt from the public drawer returns focus to its menu trigger', async () => {
  const queries = new QueryClient({
    defaultOptions: { queries: { enabled: false } },
  })
  queries.setQueryData(STATUS_QUERY_KEY, {})
  queries.setQueryData(['notice'], { success: true, data: 'Service notice' })
  const user = userEvent.setup()
  await renderReferencePage(
    <QueryClientProvider client={queries}>
      <PublicHeader showAuthButtons={false} showLanguageSwitcher={false} />
    </QueryClientProvider>
  )

  expect(screen.getAllByRole('button', { name: 'Notifications' })).toHaveLength(
    1
  )
  expect(screen.queryByRole('dialog')).toBeNull()
  const trigger = screen.getByRole('button', { name: 'Toggle navigation menu' })
  await user.click(trigger)
  const drawer = await screen.findByRole('dialog', {
    name: 'Primary navigation',
  })
  await user.click(within(drawer).getByRole('link', { name: 'Game Center' }))

  const prompt = await screen.findByRole('dialog', { name: 'Sign in required' })
  expect(
    screen.queryByRole('dialog', { name: 'Primary navigation' })
  ).toBeNull()
  await user.click(within(prompt).getByRole('button', { name: 'Cancel' }))
  expect(trigger).toHaveFocus()
  queries.clear()
})

test('the icon-only sidebar retains a named keyboard trigger and marks its current submenu link', async () => {
  const user = userEvent.setup()
  await renderReferencePage(
    <SidebarProvider open={false}>
      <Sidebar collapsible='icon'>
        <NavGroup
          title='Resources'
          items={[
            {
              title: 'Documentation',
              icon: BookOpen,
              items: [
                { title: 'Overview', url: '/docs' },
                { title: 'Reference', url: '/docs/reference' },
              ],
            },
          ]}
        />
      </Sidebar>
    </SidebarProvider>
  )

  const trigger = screen.getByRole('button', { name: 'Documentation' })
  trigger.focus()
  await user.keyboard('{Enter}')

  const item = await screen.findByRole('menuitem', { name: 'Reference' })
  expect(item).toHaveAttribute('aria-current', 'page')
  const overviewItem = screen.getByRole('menuitem', { name: 'Overview' })
  expect(overviewItem).not.toHaveAttribute('aria-current')

  await user.keyboard('{End}')
  expect(item).toHaveFocus()
  await user.keyboard('{Home}')
  expect(overviewItem).toHaveFocus()
  expect(item).toHaveAttribute('aria-current', 'page')
  const utilities = await compile('@tailwind utilities;')
  const style = document.createElement('style')
  style.textContent = utilities.build([
    ...overviewItem.classList,
    ...trigger.classList,
  ])
  document.head.append(style)
  onTestFinished(() => style.remove())
  expect(overviewItem).toHaveStyle({
    outlineStyle: 'solid',
    outlineWidth: '2px',
  })

  await user.keyboard('{Escape}')
  expect(trigger).toHaveFocus()
  expect(trigger).toHaveStyle({ outlineStyle: 'solid', outlineWidth: '2px' })
})
