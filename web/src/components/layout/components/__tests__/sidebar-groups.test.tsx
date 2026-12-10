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
  Link,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance } from 'i18next'
import { MessageSquare, Settings, User } from 'lucide-react'
import { I18nextProvider } from 'react-i18next'
import { compile } from 'tailwindcss'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'

import {
  Sidebar,
  SidebarContent,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import zh from '@/i18n/locales/zh.json'
import { STATUS_QUERY_KEY } from '@/lib/status-query'

import { NavGroup } from '../nav-group'

afterEach(() => {
  document.cookie = 'sidebar_state=; path=/; max-age=0'
  vi.unstubAllGlobals()
})

async function renderSidebar(path = '/profile', defaultOpen = true) {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const client = new QueryClient({
    defaultOptions: { queries: { enabled: false, gcTime: 0 } },
  })
  client.setQueryData(STATUS_QUERY_KEY, {
    Chats: [
      { 'Web chat': 'https://chat.example.test' },
      { 'Desktop chat': 'chat-client://open' },
    ],
  })
  const rootRoute = createRootRoute({
    component: () => (
      <SidebarProvider defaultOpen={defaultOpen}>
        <SidebarTrigger />
        <Sidebar collapsible='icon'>
          <SidebarContent role='navigation'>
            <NavGroup
              title='Management'
              items={[
                {
                  title: 'Administration',
                  icon: Settings,
                  items: [
                    { title: 'Channels', url: '/channels' },
                    { title: 'Users', url: '/users' },
                  ],
                },
              ]}
            />
            <NavGroup
              title='Personal'
              items={[{ title: 'Profile', url: '/profile', icon: User }]}
            />
            <NavGroup
              title='Chat'
              items={[
                { title: 'Chat', type: 'chat-presets', icon: MessageSquare },
              ]}
            />
          </SidebarContent>
        </Sidebar>
        <Link to='/users'>Open users from the page</Link>
        <Link to='/chat/$chatId' params={{ chatId: '0' }}>
          Open chat from the page
        </Link>
      </SidebarProvider>
    ),
  })
  const routes = ['/profile', '/channels', '/users', '/chat/$chatId'].map(
    (path) => createRoute({ getParentRoute: () => rootRoute, path })
  )
  const router = createRouter({
    routeTree: rootRoute.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return userEvent.setup()
}

test('a keyboard toggle folds only its own group and retains its expanded submenu', async () => {
  const user = await renderSidebar()
  const nav = within(screen.getByRole('navigation'))
  const group = nav.getByRole('button', { name: 'Management' })
  const administration = nav.getByRole('button', { name: 'Administration' })

  await user.tab()
  await user.tab()
  expect(group).toHaveFocus()
  const utilities = await compile('@tailwind utilities;')
  const style = document.createElement('style')
  style.textContent = utilities.build([...group.classList])
  document.head.append(style)
  onTestFinished(() => style.remove())
  expect(group).toHaveStyle({ outlineStyle: 'solid', outlineWidth: '2px' })

  await user.tab()
  expect(administration).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(nav.getByRole('link', { name: 'Channels' })).toBeVisible()

  await user.tab({ shift: true })
  expect(group).toHaveFocus()
  await user.keyboard(' ')
  expect(group).toHaveAttribute('aria-expanded', 'false')
  expect(nav.queryByRole('button', { name: 'Administration' })).toBeNull()
  expect(nav.getByRole('link', { name: 'Profile' })).toBeVisible()
  expect(group).toHaveFocus()

  await user.keyboard('{Enter}')
  expect(group).toHaveAttribute('aria-expanded', 'true')
  expect(nav.getByRole('link', { name: 'Channels' })).toBeVisible()
})

test('navigating into a folded group reveals the current link', async () => {
  const user = await renderSidebar()
  const nav = within(screen.getByRole('navigation'))
  const group = nav.getByRole('button', { name: 'Management' })
  await user.click(group)

  await user.click(
    screen.getByRole('link', { name: 'Open users from the page' })
  )
  const users = await nav.findByRole('link', { name: 'Users' })
  expect(users).toHaveAttribute('aria-current', 'page')
  expect(group).toHaveAttribute('aria-expanded', 'true')

  await user.click(group)
  expect(group).toHaveAttribute('aria-current', 'true')
  expect(nav.queryByRole('link', { name: 'Users' })).toBeNull()
})

test('the icon rail exposes a folded group through its existing flyout', async () => {
  const user = await renderSidebar('/users')
  const nav = within(screen.getByRole('navigation'))
  await user.click(nav.getByRole('button', { name: 'Management' }))
  const toggle = screen.getByRole('button', { name: 'Toggle Sidebar' })
  await user.click(toggle)

  expect(nav.queryByRole('button', { name: 'Management' })).toBeNull()
  const trigger = nav.getByRole('button', { name: 'Administration' })
  trigger.focus()
  await user.keyboard('{Enter}')
  const menu = within(await screen.findByRole('menu'))
  expect(menu.getByRole('menuitem', { name: 'Users' })).toHaveAttribute(
    'aria-current',
    'page'
  )

  await user.keyboard('{Escape}')
  expect(trigger).toHaveFocus()
  await user.click(toggle)
  expect(nav.getByRole('button', { name: 'Management' })).toHaveAttribute(
    'aria-expanded',
    'false'
  )
})

test('a chat route opens both its folded group and the preset submenu', async () => {
  const user = await renderSidebar()
  const nav = within(screen.getByRole('navigation'))
  const [group] = nav.getAllByRole('button', { name: 'Chat' })
  await user.click(group)
  await user.click(
    screen.getByRole('link', { name: 'Open chat from the page' })
  )
  expect(await nav.findByRole('link', { name: 'Web chat' })).toHaveAttribute(
    'aria-current',
    'page'
  )
})

test('a keyboard user can launch an external chat preset from the expanded sidebar', async () => {
  const openChat = vi.spyOn(window, 'open').mockReturnValue(null)
  const user = await renderSidebar()
  const nav = within(screen.getByRole('navigation'))
  await user.click(nav.getByRole('button', { name: 'Chat', expanded: false }))

  nav.getByRole('button', { name: 'Desktop chat' }).focus()
  await user.keyboard('{Enter}')

  expect(openChat).toHaveBeenCalledExactlyOnceWith(
    'chat-client://open',
    '_blank',
    'noopener'
  )
})

test('the mobile drawer offers group controls and closes after choosing a submenu link', async () => {
  vi.stubGlobal('innerWidth', 390)
  const user = await renderSidebar('/profile', false)
  await user.click(screen.getByRole('button', { name: 'Toggle Sidebar' }))
  const drawer = within(await screen.findByRole('dialog', { name: 'Sidebar' }))
  const group = drawer.getByRole('button', { name: 'Management' })
  await user.click(group)
  expect(drawer.queryByRole('button', { name: 'Administration' })).toBeNull()
  await user.click(group)
  await user.click(drawer.getByRole('button', { name: 'Administration' }))
  await user.click(drawer.getByRole('link', { name: 'Users' }))
  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Sidebar' })).toBeNull()
  })
})

test('the sidebar toggle, rail and mobile dialog use Chinese accessible text', async () => {
  vi.stubGlobal('innerWidth', 390)
  const i18n = createInstance()
  await i18n.init({
    lng: 'zh',
    resources: {
      zh: {
        translation: { ...zh.translation, 'Toggle Sidebar': '切换侧边栏' },
      },
    },
  })
  const user = userEvent.setup()
  render(
    <I18nextProvider i18n={i18n}>
      <SidebarProvider>
        <SidebarTrigger />
        <SidebarRail />
        <Sidebar collapsible='icon' />
      </SidebarProvider>
    </I18nextProvider>
  )

  const [toggle, rail] = screen.getAllByRole('button', { name: '切换侧边栏' })
  expect(toggle).toHaveAttribute('title', '切换侧边栏')
  expect(rail).toHaveAttribute('title', '切换侧边栏')
  await user.click(toggle)

  const drawer = await screen.findByRole('dialog', { name: '侧边栏' })
  expect(drawer).toHaveAccessibleDescription('显示移动侧边栏。')
})
