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
import { expect, test, vi } from 'vitest'

import { api } from '@/lib/api'

import { ContentSettings } from '..'
import { SiteSettings } from '../../site'

test('editing an FAQ keeps it local until the page save bar applies it', async () => {
  const user = userEvent.setup()
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  let faq = '[]'
  vi.spyOn(api, 'get').mockImplementation(async () => ({
    data: { success: true, data: [{ key: 'console_setting.faq', value: faq }] },
  }))
  const update = vi.spyOn(api, 'put').mockImplementation(async (_url, body) => {
    faq = (body as { value: string }).value
    return { data: { success: true } }
  })
  const root = createRootRoute()
  const auth = createRoute({ id: '_authenticated', getParentRoute: () => root })
  const page = createRoute({
    path: '/system-settings/content/$section',
    getParentRoute: () => auth,
    component: ContentSettings,
  })
  const router = createRouter({
    routeTree: root.addChildren([auth.addChildren([page])]),
    history: createMemoryHistory({
      initialEntries: ['/system-settings/content/faq'],
    }),
  })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )

  try {
    const save = await screen.findByRole('button', { name: 'Save Settings' })
    expect(save).toBeDisabled()
    expect(screen.getByRole('switch', { name: 'Enabled' })).toBeChecked()
    const list = screen.getByRole('region', { name: 'FAQ' })
    expect(list).toHaveAttribute('tabindex', '0')

    await user.click(screen.getByRole('button', { name: 'Add FAQ' }))
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Add FAQ' })
    )
    await user.type(
      dialog.getByRole('textbox', { name: 'Question' }),
      'Where are my logs?'
    )
    await user.type(
      dialog.getByRole('textbox', { name: 'Answer' }),
      'Open Usage Logs.'
    )
    await user.click(dialog.getByRole('button', { name: 'Add' }))

    expect(await within(list).findByText('Where are my logs?')).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('Unsaved changes')
    expect(update).not.toHaveBeenCalled()
    await user.click(save)

    await waitFor(() =>
      expect(update).toHaveBeenCalledExactlyOnceWith('/api/option/', {
        key: 'console_setting.faq',
        value: JSON.stringify([
          { id: 1, question: 'Where are my logs?', answer: 'Open Usage Logs.' },
        ]),
      })
    )
    await waitFor(() => expect(save).toBeDisabled())
    expect(screen.queryByText('Unsaved changes')).not.toBeInTheDocument()
  } finally {
    cleanup()
    client.clear()
  }
})

test('keeps a notice draft when directory navigation is cancelled and saves only on request', async () => {
  const user = userEvent.setup()
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  let notice = 'Service window'
  vi.spyOn(api, 'get').mockImplementation(async () => ({
    data: { success: true, data: [{ key: 'Notice', value: notice }] },
  }))
  const update = vi.spyOn(api, 'put').mockImplementation(async (_url, body) => {
    notice = (body as { value: string }).value
    return { data: { success: true } }
  })
  const root = createRootRoute()
  const auth = createRoute({ id: '_authenticated', getParentRoute: () => root })
  const page = createRoute({
    path: '/system-settings/site/$section',
    getParentRoute: () => auth,
    component: SiteSettings,
  })
  const router = createRouter({
    routeTree: root.addChildren([auth.addChildren([page])]),
    history: createMemoryHistory({
      initialEntries: ['/system-settings/site/notice'],
    }),
  })
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  try {
    const input = await screen.findByRole('textbox', {
      name: 'Announcement content',
    })
    const save = screen.getByRole('button', { name: 'Save notice' })
    expect(save).toBeDisabled()
    await user.type(input, ' on Friday')
    expect(screen.getByRole('status')).toHaveTextContent('Unsaved changes')
    await user.click(screen.getByRole('button', { name: 'Site & Branding' }))
    const directory = within(await screen.findByRole('dialog'))
    await user.click(
      directory.getByRole('link', { name: /^Sidebar modules$/i })
    )
    const guard = within(
      await screen.findByRole('alertdialog', { name: 'Unsaved changes' })
    )
    await user.click(guard.getByRole('button', { name: 'Stay' }))
    expect(input).toHaveValue('Service window on Friday')
    expect(update).not.toHaveBeenCalled()
    await user.click(save)
    await waitFor(() =>
      expect(update).toHaveBeenCalledExactlyOnceWith('/api/option/', {
        key: 'Notice',
        value: 'Service window on Friday',
      })
    )
    await waitFor(() => expect(save).toBeDisabled())
  } finally {
    cleanup()
    client.clear()
  }
})
