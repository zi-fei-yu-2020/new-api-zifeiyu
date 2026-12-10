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
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { Route as ModelsRoute } from '@/routes/_authenticated/system-settings/models/$section'
import { Route as OperationsRoute } from '@/routes/_authenticated/system-settings/operations/$section'
import { Route as PoliciesRoute } from '@/routes/_authenticated/system-settings/request-policies/$section'
import { Route as PolicyIndexRoute } from '@/routes/_authenticated/system-settings/request-policies/index'
import { Route as SecurityRoute } from '@/routes/_authenticated/system-settings/security/$section'

import { RequestPolicies } from '..'
import { SiteSettings } from '../../site'
import {
  defaultRequestPolicySettings,
  type RequestPolicySettings,
} from '../defaults'

type PolicyBeforeLoad = (context: { params: { section: string } }) => void

let queryClient: QueryClient
let settings: RequestPolicySettings

function optionsResponse() {
  return {
    success: true,
    data: Object.entries(settings).map(([key, value]) => ({
      key,
      value: String(value),
    })),
  }
}

async function renderPolicies(path: string) {
  const root = createRootRoute()
  const authenticated = createRoute({
    getParentRoute: () => root,
    id: '_authenticated',
  })
  const policyRoute = createRoute({
    getParentRoute: () => authenticated,
    path: '/system-settings/request-policies/$section',
    beforeLoad: PoliciesRoute.options.beforeLoad as PolicyBeforeLoad,
    component: RequestPolicies,
  })
  const routes = [
    policyRoute,
    createRoute({
      getParentRoute: () => authenticated,
      path: '/system-settings/request-policies/',
      beforeLoad: PolicyIndexRoute.options.beforeLoad as () => void,
    }),
    createRoute({
      getParentRoute: () => authenticated,
      path: '/system-settings/models/$section',
      beforeLoad: ModelsRoute.options.beforeLoad as PolicyBeforeLoad,
    }),
    createRoute({
      getParentRoute: () => authenticated,
      path: '/system-settings/security/$section',
      beforeLoad: SecurityRoute.options.beforeLoad as PolicyBeforeLoad,
    }),
    createRoute({
      getParentRoute: () => authenticated,
      path: '/request-processing',
    }),
    createRoute({
      getParentRoute: () => authenticated,
      path: '/system-settings/operations/$section',
      beforeLoad: OperationsRoute.options.beforeLoad as PolicyBeforeLoad,
    }),
    createRoute({
      getParentRoute: () => authenticated,
      path: '/system-settings/site/$section',
      component: SiteSettings,
    }),
  ]
  const router = createRouter({
    routeTree: root.addChildren([authenticated.addChildren(routes)]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  await act(() => router.load())
  return router
}

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  settings = {
    ...defaultRequestPolicySettings,
    RetryTimes: 2,
    AutomaticRetryStatusCodes: '429,500-503',
    AutomaticDisableChannelEnabled: true,
    AutomaticEnableChannelEnabled: true,
    'monitor_setting.auto_test_channel_enabled': true,
    'channel_affinity_setting.rules': JSON.stringify([
      {
        name: 'Existing session rule',
        model_regex: ['gpt-.*'],
        path_regex: ['/v1/chat/completions'],
        key_sources: [{ type: 'request_header', key: 'X-Session-ID' }],
        ttl_seconds: 600,
        skip_retry_on_failure: true,
        include_using_group: true,
        include_model_name: false,
        include_rule_name: true,
        param_override_template: { temperature: 0 },
      },
    ]),
  }
  vi.spyOn(api, 'patch').mockResolvedValue({
    data: {
      success: true,
      data: { options: {} },
    },
  })
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/api/option/') return { data: optionsResponse() }
    if (url === '/api/option/request_policy') {
      return {
        data: {
          success: true,
          data: {
            options: Object.fromEntries(
              Object.entries(settings).map(([key, value]) => [
                key,
                String(value),
              ])
            ),
          },
        },
      }
    }
    return {
      data: {
        success: true,
        data: {
          enabled: false,
          total: 0,
          unknown: 0,
          by_rule_name: {},
          cache_capacity: 100000,
          cache_algo: 'lru',
        },
      },
    }
  })
  vi.spyOn(api, 'put').mockResolvedValue({ data: { success: true } })
})

afterEach(() => {
  cleanup()
  queryClient.clear()
})

describe('request policy settings', () => {
  it('the settings directory marks the current page and opens another category with the keyboard', async () => {
    const user = userEvent.setup()
    await renderPolicies('/system-settings/request-policies/routing')

    const trigger = screen.getByRole('button', { name: 'Request policies' })
    trigger.focus()
    await user.keyboard('{Enter}')
    const directory = within(
      await screen.findByRole('dialog', { name: 'System Settings' })
    )
    expect(
      directory.getByRole('link', {
        name: 'Sessions and retries',
        current: 'page',
      })
    ).toHaveClass('aria-[current=page]:bg-sidebar-accent')

    const search = directory.getByRole('textbox', { name: 'Search settings' })
    await user.type(search, 'site system')
    const match = directory.getByRole('link', { name: 'System Information' })
    expect(match).toBeVisible()
    expect(
      directory.queryByRole('link', { name: 'Sessions and retries' })
    ).not.toBeInTheDocument()
    await user.clear(search)
    await user.type(search, 'nonexistent-page')
    expect(directory.getByRole('status')).toHaveTextContent('No results found')
    await user.click(directory.getByRole('button', { name: 'Clear search' }))
    expect(search).toHaveFocus()
    const site = directory.getByRole('button', { name: 'Site & Branding' })
    site.focus()
    await user.keyboard('{Enter}')
    const destination = await directory.findByRole('link', {
      name: 'System Information',
    })
    destination.focus()
    await user.keyboard('{Enter}')

    expect(
      await screen.findByRole('textbox', { name: 'System Name' })
    ).toHaveValue('New API')
    expect(
      screen.queryByRole('dialog', { name: 'System Settings' })
    ).not.toBeInTheDocument()
  })

  it('treats restoring the navigation defaults as an edit until they are saved', async () => {
    const user = userEvent.setup()
    let stored = JSON.stringify({ home: false })
    vi.mocked(api.get).mockImplementation(async () => ({
      data: {
        success: true,
        data: [{ key: 'HeaderNavModules', value: stored }],
      },
    }))
    vi.mocked(api.put).mockImplementation(async (_url, body) => {
      stored = (body as { value: string }).value
      return { data: { success: true } }
    })

    await renderPolicies('/system-settings/site/header-navigation')
    const save = await screen.findByRole('button', { name: 'Save navigation' })
    const home = screen.getByRole('switch', { name: 'Home' })
    expect(home).not.toBeChecked()
    expect(save).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Reset to default' }))
    expect(home).toBeChecked()
    expect(save).toBeEnabled()
    expect(screen.getByRole('status')).toHaveTextContent('Unsaved changes')
    expect(api.put).not.toHaveBeenCalled()

    await user.click(save)
    await waitFor(() => expect(save).toBeDisabled())
    expect(api.put).toHaveBeenCalledExactlyOnceWith('/api/option/', {
      key: 'HeaderNavModules',
      value: stored,
    })
    expect(JSON.parse(stored).home).toBe(true)
  })

  it('requires confirmation to leave an unsaved policy through the directory', async () => {
    const user = userEvent.setup()
    const router = await renderPolicies(
      '/system-settings/request-policies/routing'
    )
    const retries = await screen.findByRole('spinbutton', {
      name: 'Maximum retries',
    })
    fireEvent.change(retries, { target: { value: '6' } })
    expect(screen.getByText('Unsaved changes')).toHaveAttribute(
      'role',
      'status'
    )

    await user.click(screen.getByRole('button', { name: 'Request policies' }))
    const directory = within(
      await screen.findByRole('dialog', { name: 'System Settings' })
    )
    await user.click(directory.getByRole('link', { name: 'Channel health' }))
    const confirmation = within(
      await screen.findByRole('alertdialog', { name: 'Unsaved changes' })
    )
    await user.click(confirmation.getByRole('button', { name: 'Stay' }))

    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    )
    expect(router.state.location.pathname).toBe(
      '/system-settings/request-policies/routing'
    )
    expect(retries).toHaveValue(6)

    await user.click(screen.getByRole('button', { name: 'Request policies' }))
    const reopened = within(
      await screen.findByRole('dialog', { name: 'System Settings' })
    )
    await user.click(reopened.getByRole('link', { name: 'Channel health' }))
    const discard = within(
      await screen.findByRole('alertdialog', { name: 'Unsaved changes' })
    )
    await user.click(discard.getByRole('button', { name: 'Leave' }))
    expect(
      await screen.findByRole('heading', { name: 'Channel health' })
    ).toBeVisible()
    expect(
      screen.queryByRole('spinbutton', { name: 'Maximum retries' })
    ).not.toBeInTheDocument()
    expect(api.patch).not.toHaveBeenCalled()
  })

  it('jumps to the retry budget without leaving the draft or scrolling the save bar', async () => {
    const user = userEvent.setup()
    const router = await renderPolicies(
      '/system-settings/request-policies/routing'
    )
    const retries = await screen.findByRole('spinbutton', {
      name: 'Maximum retries',
    })
    fireEvent.change(retries, { target: { value: '5' } })

    const outline = screen.getByRole('navigation', {
      name: 'Sessions and retries',
    })
    const jump = within(outline).getByRole('button', { name: 'Retry budget' })
    const heading = screen.getByRole('heading', { name: 'Retry budget' })
    const scrollIntoView = vi.fn()
    Object.defineProperty(heading, 'scrollIntoView', { value: scrollIntoView })
    expect(
      within(outline).getByRole('button', { current: 'location' })
    ).not.toBe(jump)
    jump.focus()
    await user.keyboard('{Enter}')
    expect(jump).toHaveAttribute('aria-current', 'location')
    expect(
      within(outline).getByRole('combobox', { name: 'On this page' })
    ).toHaveValue(heading.id)

    expect(heading).toHaveFocus()
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' })
    const mobileOutline = within(outline).getByRole('combobox', {
      name: 'On this page',
    })
    const sessionRules = screen.getByRole('heading', { name: 'Session rules' })
    await user.selectOptions(mobileOutline, sessionRules.id)
    expect(sessionRules).toHaveFocus()
    expect(router.state.location.pathname).toBe(
      '/system-settings/request-policies/routing'
    )
    expect(retries).toHaveValue(5)
    expect(api.patch).not.toHaveBeenCalled()
    const save = screen.getByRole('button', { name: 'Save Changes' })
    const scrollPane = outline.closest('.overflow-auto')
    expect(scrollPane).not.toBeNull()
    expect(scrollPane).not.toContainElement(save)
    await user.click(save)
    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledExactlyOnceWith(
        '/api/option/request_policy',
        { options: { RetryTimes: '5' } }
      )
    )
  })

  it.each([
    ['retry', 'Save Changes'],
    ['health', 'Save Changes'],
    ['affinity', 'Save Changes'],
  ])(
    'opening %s and saving unchanged values does not write options',
    async (section, saveLabel) => {
      await renderPolicies(`/system-settings/request-policies/${section}`)
      const save = await screen.findByRole('button', { name: saveLabel })
      expect(api.put).not.toHaveBeenCalled()
      expect(save).toBeDisabled()
      await userEvent.click(save)
      expect(api.put).not.toHaveBeenCalled()
    }
  )

  it.each([
    [
      'health',
      'Channel test concurrency',
      '4',
      'monitor_setting.channel_test_concurrency',
      4,
    ],
  ])(
    'saving a changed %s field writes only that original option key',
    async (section, label, input, key, value) => {
      await renderPolicies(`/system-settings/request-policies/${section}`)
      fireEvent.change(await screen.findByRole('spinbutton', { name: label }), {
        target: { value: input },
      })
      await userEvent.click(
        screen.getByRole('button', { name: 'Save Changes' })
      )
      await waitFor(() =>
        expect(api.patch).toHaveBeenCalledExactlyOnceWith(
          '/api/option/request_policy',
          { options: { [key]: String(value) } }
        )
      )
    }
  )

  it('invalid retry status ranges show validation and do not write options', async () => {
    await renderPolicies('/system-settings/request-policies/retry')
    const codes = await screen.findByRole('textbox', {
      name: 'Auto-retry status codes',
    })
    expect(codes).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Advanced settings' })
    ).not.toBeInTheDocument()
    fireEvent.change(codes, { target: { value: '599-500' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(codes).toHaveAttribute('aria-invalid', 'true')
    expect(api.put).not.toHaveBeenCalled()
  })

  it('a rejected save keeps the edited retry value and allows another save', async () => {
    vi.mocked(api.patch).mockResolvedValue({
      data: { success: false, message: 'Save rejected' },
    })
    await renderPolicies('/system-settings/request-policies/retry')
    const retries = await screen.findByRole('spinbutton', {
      name: 'Maximum retries',
    })
    fireEvent.change(retries, { target: { value: '4' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled()
    )
    expect(retries).toHaveValue(4)
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    await waitFor(() => expect(api.patch).toHaveBeenCalledTimes(2))
  })

  it('failed initial loading shows a retry action instead of editable fallback values', async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error('Unavailable'))
    await renderPolicies('/system-settings/request-policies/retry')
    expect(await screen.findByText('Failed to load settings')).toBeVisible()
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(
      await screen.findByRole('spinbutton', {
        name: 'Maximum retries',
      })
    ).toHaveValue(2)
    expect(api.put).not.toHaveBeenCalled()
  })

  it('turning scheduled checks off explains recovery without changing the recovery setting', async () => {
    await renderPolicies('/system-settings/request-policies/health')
    await userEvent.click(
      await screen.findByRole('switch', { name: 'Scheduled channel tests' })
    )
    expect(
      screen.getByText(
        'Scheduled recovery is off. Bulk channel tests can still re-enable automatically disabled channels.'
      )
    ).toBeVisible()
    expect(
      screen.getByRole('switch', { name: 'Re-enable on success' })
    ).toBeChecked()
    expect(api.put).not.toHaveBeenCalled()
  })

  it('the affinity cache section opens with the keyboard and keeps the existing values', async () => {
    await renderPolicies('/system-settings/request-policies/affinity')
    const toggle = await screen.findByRole('button', {
      name: 'Affinity cache settings',
    })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    toggle.focus()
    await userEvent.keyboard('{Enter}')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('spinbutton', { name: 'Maximum cached sessions' })
    ).toHaveValue(100000)
    expect(
      screen.getByRole('spinbutton', {
        name: 'Default session lifetime (seconds)',
      })
    ).toHaveValue(3600)
    expect(api.put).not.toHaveBeenCalled()
  })

  it.each([
    '/system-settings/security/sensitive-words',
    '/system-settings/request-policies/filtering',
  ])(
    '%s opens request processing, where sensitive words live now',
    async (path) => {
      const router = await renderPolicies(path)
      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/request-processing')
      )
    }
  )

  it.each([
    ['/system-settings/models/channel-affinity', 'routing'],
    ['/system-settings/models/routing-reliability', 'routing'],
    ['/system-settings/operations/monitoring', 'health'],
    ['/system-settings/request-policies/', 'routing'],
    ['/system-settings/request-policies/unknown', 'routing'],
  ])('%s opens the corresponding policy page', async (path, section) => {
    const router = await renderPolicies(path)
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `/system-settings/request-policies/${section}`
      )
    )
    expect(api.put).not.toHaveBeenCalled()
  })
})
