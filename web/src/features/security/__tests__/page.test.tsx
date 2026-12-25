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
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Profile } from '@/features/profile'
import type { UserProfile } from '@/features/profile/types'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

import { Security } from '../index'

const profile: UserProfile = {
  id: 1,
  username: 'alice',
  display_name: 'Alice',
  role: 1,
  group: 'default',
  quota: 1000000,
  used_quota: 0,
  request_count: 0,
  status: 1,
  aff_count: 0,
  aff_quota: 0,
  aff_history_quota: 0,
  created_time: 0,
  setting: JSON.stringify({
    notify_type: 'email',
    quota_warning_threshold: 500000,
  }),
}

const providerName = 'EnterpriseIdentityProvider'.repeat(3)

beforeEach(() => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
  })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  useAuthStore
    .getState()
    .auth.setUser({ ...profile, permissions: { sidebar_settings: false } })
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/api/user/access_tokens') {
      return { data: { success: true, data: { items: [], legacy: null } } }
    }
    if (url === '/api/user/access_tokens/catalog') {
      return {
        data: {
          success: true,
          data: { groups: [], max_tokens: 20, default_expiry_days: 30 },
        },
      }
    }
    if (url === '/api/user/self') {
      return { data: { success: true, data: profile } }
    }
    if (url.startsWith('/api/user/checkin?month=')) {
      return {
        data: {
          success: true,
          data: {
            enabled: true,
            stats: {
              checked_in_today: false,
              total_checkins: 4,
              total_quota: 500000,
              checkin_count: 0,
              records: [],
            },
          },
        },
      }
    }
    if (url === '/api/user/passkey') {
      return { data: { success: true, data: { enabled: false } } }
    }
    if (url === '/api/user/2fa/status') {
      return {
        data: {
          success: true,
          data: { enabled: false, locked: false, backup_codes_remaining: 0 },
        },
      }
    }
    if (url === '/api/user/sessions') {
      return { data: { success: true, data: [] } }
    }
    throw new Error(`Unexpected GET ${url}`)
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  useAuthStore.getState().auth.reset()
  vi.restoreAllMocks()
})

async function renderPage(path = '/security', checkinEnabled = false) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  client.setQueryData(['status'], {
    checkin_enabled: checkinEnabled,
    wechat_login: true,
    github_oauth: true,
    oidc_enabled: true,
    custom_oauth_providers: [
      {
        id: 1,
        name: providerName,
        slug: 'gitea',
        client_id: 'test-client',
        authorization_endpoint: 'https://example.com/oauth/authorize',
        scopes: 'openid',
      },
    ],
  })
  const root = createRootRoute()
  const security = createRoute({
    getParentRoute: () => root,
    path: '/security',
    component: Security,
  })
  const personal = createRoute({
    getParentRoute: () => root,
    path: '/profile',
    component: Profile,
  })
  const router = createRouter({
    routeTree: root.addChildren([security, personal]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  await router.load()
  const rendered = render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return { ...rendered, router }
}

describe('account pages', () => {
  it('places verification before credential management and keeps account deletion last', async () => {
    await renderPage()
    const login = await screen.findByRole('region', {
      name: 'Login & Authentication',
    })
    expect(
      screen
        .getAllByRole('region')
        .map((region) => within(region).getAllByRole('heading')[0].textContent)
    ).toEqual([
      'Login & Authentication',
      'Security verification',
      'Sessions & Access',
      'Privacy',
      'Account Actions',
    ])
    expect(
      within(login).getByRole('button', { name: 'Change Password' })
    ).toBeVisible()
    expect(within(login).getByText('Account Bindings')).toBeVisible()
    const verification = screen.getByRole('region', {
      name: 'Security verification',
    })
    expect(await within(verification).findByText('Passkey Login')).toBeVisible()
    expect(
      await within(verification).findByText('Two-Factor Authentication')
    ).toBeVisible()
    const access = screen.getByRole('region', { name: 'Sessions & Access' })
    expect(within(access).getByText('Access tokens')).toBeVisible()
    expect(
      await within(access).findByText('No active login sessions')
    ).toBeVisible()
    expect(
      within(screen.getByRole('region', { name: 'Privacy' })).getByRole(
        'switch',
        { name: 'Record IP Address' }
      )
    ).toBeVisible()
    const actions = screen.getByRole('region', { name: 'Account Actions' })
    expect(
      verification.compareDocumentPosition(actions) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      within(actions).getByRole('button', { name: 'Delete Account' })
    ).toBeVisible()
  })

  it('keeps long custom binding labels readable with a reachable action', async () => {
    await renderPage()
    const bindings = await screen.findByRole('list', {
      name: 'Account Bindings',
    })
    expect(within(bindings).getAllByRole('listitem')).toHaveLength(5)
    const provider = within(bindings).getByText(providerName)
    expect(provider).toHaveClass('wrap-anywhere')
    const providerRow = within(bindings)
      .getAllByRole('listitem')
      .find((item) => item.contains(provider))
    expect(providerRow).toBeDefined()
    const action = within(providerRow as HTMLElement).getByRole('button', {
      name: 'Bind',
    })
    expect(action).toBeEnabled()
    expect(action).toHaveClass('min-h-11')
    expect(screen.queryByText('Custom OAuth')).not.toBeInTheDocument()
  })

  it('gives session and token actions their own row in narrow cards', async () => {
    await renderPage()
    const access = await screen.findByRole('region', {
      name: 'Sessions & Access',
    })

    const signOutOthers = within(access).getByRole('button', {
      name: 'Sign out other sessions',
    })
    const createToken = within(access).getByRole('button', {
      name: 'Create access token',
    })
    for (const button of [signOutOthers, createToken]) {
      expect(button).toBeVisible()
      expect(button).toHaveClass('whitespace-normal')
      expect(button.closest('[data-slot=card-header]')).toHaveClass(
        'flex-col',
        '@xl/security-card:flex-row'
      )
    }
  })

  it('lets verification statuses move to another line in narrow cards', async () => {
    await renderPage()
    const verification = await screen.findByRole('region', {
      name: 'Security verification',
    })

    const statusTitle = await within(verification).findByText(
      'Two-Step Verification'
    )
    expect(statusTitle.parentElement).toHaveClass('flex-wrap')
    expect(
      within(verification).getByRole('button', { name: 'Enable' })
    ).toBeVisible()
  })

  it('moves keyboard focus and scroll to Sessions & Access from the security index', async () => {
    const user = userEvent.setup()
    await renderPage()
    const index = within(
      await screen.findByRole('navigation', { name: 'Security & Access' })
    )
    const heading = screen.getByRole('heading', { name: 'Sessions & Access' })
    const scrollIntoView = vi.fn()
    Object.defineProperty(heading, 'scrollIntoView', { value: scrollIntoView })

    index.getByRole('button', { name: 'Sessions & Access' }).focus()
    await user.keyboard('{Enter}')

    expect(heading).toHaveFocus()
    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'start' })
  })

  it('the password action opens the existing dialog by keyboard and Escape closes it', async () => {
    const user = userEvent.setup()
    await renderPage()
    const action = await screen.findByRole('button', {
      name: 'Change Password',
    })
    action.focus()
    await user.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog', {
      name: 'Change Password',
    })
    expect(within(dialog).getByLabelText('Current Password')).toBeVisible()
    expect(
      within(dialog).getByLabelText('New Password', { exact: true })
    ).toBeVisible()
    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    )
  })

  it('Profile retains preferences and no longer mounts security controls or requests', async () => {
    await renderPage('/profile')
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Save Settings' })
      ).toBeVisible()
    )
    const index = within(screen.getByRole('navigation', { name: 'Profile' }))
    expect(index.getByRole('button', { name: 'Account Info' })).toBeVisible()
    expect(
      index.queryByRole('button', { name: 'Sidebar Personal Settings' })
    ).not.toBeInTheDocument()
    expect(
      index.queryByRole('button', { name: 'Daily Check-in' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Change Password' })
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Account Bindings')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('switch', { name: 'Record IP Address' })
    ).not.toBeInTheDocument()
    expect(api.get).not.toHaveBeenCalledWith('/api/user/passkey')
    expect(api.get).not.toHaveBeenCalledWith('/api/user/2fa/status')
    expect(api.get).not.toHaveBeenCalledWith('/api/user/sessions')
  })

  it('jumps between profile sections without resetting unsaved notification preferences', async () => {
    const user = userEvent.setup()
    await renderPage('/profile')
    const index = within(
      await screen.findByRole('navigation', { name: 'Profile' })
    )
    const notifications = screen.getByRole('region', { name: 'Notifications' })
    const jumpToNotifications = index.getByRole('button', {
      name: 'Notifications',
    })
    await user.click(jumpToNotifications)
    expect(notifications).toHaveFocus()
    const email = await within(notifications).findByRole('textbox', {
      name: 'Notification Email',
    })
    await user.type(email, 'alerts@example.test')

    const jumpToPreferences = index.getByRole('button', { name: 'Preferences' })
    expect(index.getAllByRole('list')).toHaveLength(1)
    expect(jumpToNotifications.closest('li')).not.toContainElement(
      jumpToPreferences
    )
    jumpToPreferences.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('heading', { name: 'Preferences' })).toHaveFocus()
    expect(
      within(notifications).getByRole('switch', {
        name: 'Accept Unpriced Models',
      })
    ).toBeVisible()

    await user.click(
      index.getByRole('button', { name: 'Language Preferences' })
    )
    expect(
      screen.getByRole('region', { name: 'Language Preferences' })
    ).toHaveFocus()
    await user.click(jumpToNotifications)

    expect(notifications).toHaveFocus()
    expect(email).toHaveValue('alerts@example.test')
  })

  it('exposes sidebar preferences through its index when permission allows', async () => {
    const user = userEvent.setup()
    useAuthStore.getState().auth.setUser({
      ...profile,
      permissions: { sidebar_settings: true },
    })
    await renderPage('/profile')
    const index = within(
      await screen.findByRole('navigation', { name: 'Profile' })
    )
    await user.click(
      index.getByRole('button', { name: 'Sidebar Personal Settings' })
    )

    const sidebar = screen.getByRole('region', {
      name: 'Sidebar Personal Settings',
    })
    expect(sidebar).toHaveFocus()
    const playground = within(sidebar).getByRole('switch', {
      name: 'Playground',
    })
    expect(playground).not.toHaveAttribute('aria-disabled', 'true')
    await user.click(within(sidebar).getByRole('switch', { name: 'Chat Area' }))
    expect(playground).toHaveAttribute('aria-disabled', 'true')
  })

  it('jumps to enabled check-in and supports the calendar disclosure by keyboard', async () => {
    const user = userEvent.setup()
    await renderPage('/profile', true)
    const index = within(screen.getByRole('navigation', { name: 'Profile' }))
    await user.click(index.getByRole('button', { name: 'Daily Check-in' }))

    const checkin = screen.getByRole('region', { name: 'Daily Check-in' })
    expect(checkin).toHaveFocus()
    const disclosure = await within(checkin).findByRole('button', {
      name: 'Daily Check-in',
    })
    expect(disclosure).toHaveAttribute('aria-expanded', 'true')
    disclosure.focus()
    await user.keyboard('{Enter}')
    expect(disclosure).toHaveAttribute('aria-expanded', 'false')
    expect(
      within(checkin).queryByRole('button', { name: 'Next' })
    ).not.toBeInTheDocument()

    await user.keyboard('{Enter}')
    expect(disclosure).toHaveAttribute('aria-expanded', 'true')
    const today = within(checkin).getByRole('button', { current: 'date' })
    expect(today).toBeVisible()
    expect(today).toHaveClass('text-primary')
    expect(within(checkin).getByText('Total check-ins')).toBeVisible()
    expect(
      within(checkin).getByRole('button', { name: 'Check in now' })
    ).toBeEnabled()
  })

  it('a failed profile load offers retry before exposing account actions', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { success: false } })
    const user = userEvent.setup()
    await renderPage()
    expect(await screen.findByText('Failed to load profile')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Delete Account' })
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(
      await screen.findByRole('button', { name: 'Delete Account' })
    ).toBeVisible()
  })
})
