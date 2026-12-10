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
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance, type i18n } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { api } from '@/lib/api'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

import { SystemInstancesPanel } from '../components/system-instances-panel'
import type {
  NodeSync,
  NodeSyncTopicState,
  SystemInstance,
  SystemInstanceStatus,
} from '../types'

const synced: NodeSyncTopicState = {
  synced: true,
  applied_at: 1730650000,
  error: '',
  errors: {},
}
const lagging: NodeSyncTopicState = { ...synced, synced: false, applied_at: 0 }
const applied = { revision: 1, applied_at: 1730650000 }

function instance(
  name: string,
  status: SystemInstanceStatus,
  withSync = true
): SystemInstance {
  return {
    node_name: name,
    status,
    stale_after_seconds: 90,
    started_at: 1730640000,
    last_seen_at: 1730650000,
    info: withSync ? { sync: { options: applied } } : {},
  }
}

const instances = [
  {
    ...instance('node-a', 'online'),
    info: {
      sync: { options: applied },
      runtime: { version: 'v1.2.3', goos: 'linux', goarch: 'amd64' },
      resources: { cpu: { usage_percent: 12.5 }, memory: { usage_percent: 0 } },
    },
  },
  {
    ...instance('node-b', 'online'),
    info: {
      sync: { options: applied },
      resources: {
        cpu: { usage_percent: 69 },
        memory: { usage_percent: 70 },
        storage: { used_percent: 90 },
      },
    },
  },
  instance('node-c', 'online'),
  { ...instance('node-d', 'stale'), info: { node: { name: 'offline-edge' } } },
  instance('node-e', 'online', false),
]

const sync: NodeSync = {
  topics: ['options', 'plugins', 'search_index'].map((topic) => ({
    topic,
    revision: 1,
    updated_at: 1730650000,
    updated_by: 'node-a',
  })),
  nodes: [
    {
      node_name: 'node-a',
      online: true,
      topics: { options: synced, plugins: synced, search_index: synced },
    },
    {
      node_name: 'node-b',
      online: true,
      topics: { options: synced, plugins: lagging, search_index: synced },
    },
    {
      node_name: 'node-c',
      online: true,
      topics: {
        options: synced,
        plugins: { ...synced, errors: { incho: 'missing export' } },
        search_index: { ...lagging, error: 'index busy' },
      },
    },
    {
      node_name: 'node-d',
      online: false,
      topics: { options: synced, plugins: synced, search_index: synced },
    },
    {
      node_name: 'node-e',
      online: true,
      topics: { options: lagging, plugins: lagging, search_index: lagging },
    },
  ],
}

beforeEach(() => {
  useAuthStore
    .getState()
    .auth.setUser({ id: 1, username: 'root', role: ROLE.SUPER_ADMIN })
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/api/system-info/instances') {
      return { data: { success: true, message: '', data: instances } }
    }
    if (url === '/api/system-info/sync') {
      return { data: { success: true, message: '', data: sync } }
    }
    throw new Error(`Unexpected GET ${url}`)
  })
})

afterEach(() => {
  useAuthStore.getState().auth.setUser(null)
  vi.restoreAllMocks()
})

function renderPanel(language?: i18n) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const panel = (
    <QueryClientProvider client={client}>
      <SystemInstancesPanel />
    </QueryClientProvider>
  )
  render(
    language ? (
      <I18nextProvider i18n={language}>{panel}</I18nextProvider>
    ) : (
      panel
    )
  )
}

test('the device ledger shows each online node as synced, updating or failed', async () => {
  renderPanel()

  const nodeA = within(await screen.findByRole('article', { name: 'node-a' }))
  expect(await nodeA.findByRole('button', { name: 'Synced' })).toBeVisible()
  expect(nodeA.getByText('online')).toHaveClass('bg-success/10')
  expect(
    within(screen.getByRole('article', { name: 'offline-edge' })).getByText(
      'stale'
    )
  ).toHaveClass('bg-warning/15')
  expect(
    within(screen.getByRole('article', { name: 'node-b' })).getByRole(
      'button',
      { name: 'Updating' }
    )
  ).toBeVisible()
  expect(
    within(screen.getByRole('button', { name: 'Updating' })).getByText(
      'Updating'
    )
  ).toHaveClass('bg-info/10')
  expect(
    within(screen.getByRole('article', { name: 'node-c' })).getByRole(
      'button',
      { name: 'Update failed' }
    )
  ).toBeVisible()
})

test('keyboard users move from refresh directly to the first actionable device detail', async () => {
  const user = userEvent.setup()
  renderPanel()
  const panel = within(screen.getByRole('region', { name: 'Instances' }))
  const list = within(await panel.findByRole('list', { name: 'Instances' }))
  const syncDetail = await list.findByRole('button', { name: 'Synced' })

  panel.getByRole('button', { name: 'Refresh' }).focus()
  await user.tab()

  expect(syncDetail).toHaveFocus()
})

test('an offline node or one that reports no sync does not show an actionable sync status', async () => {
  renderPanel()

  await screen.findByRole('button', { name: 'Synced' })
  for (const name of ['offline-edge', 'node-e']) {
    const node = within(screen.getByRole('article', { name }))
    expect(
      node.queryByRole('button', { name: /synced|updating|update failed/i })
    ).not.toBeInTheDocument()
  }
})

test('hovering a node lists each topic with its state and failures', async () => {
  const user = userEvent.setup()
  renderPanel()
  const node = within(await screen.findByRole('article', { name: 'node-c' }))

  await user.hover(await node.findByRole('button', { name: 'Update failed' }))

  const tooltip = await waitFor(() => {
    const content = document.querySelector('[data-slot="tooltip-content"]')
    expect(content).not.toBeNull()
    return content as HTMLElement
  })
  const topics = within(tooltip).getAllByRole('listitem')
  expect(topics.map((topic) => topic.textContent)).toEqual([
    'SettingsSynced',
    'PluginsUpdate failedincho: missing export',
    'search_indexUpdate failedindex busy',
  ])
  expect(within(tooltip).getByText('incho: missing export')).toHaveClass(
    'text-sm',
    'leading-relaxed',
    'wrap-anywhere'
  )
})

test('known readings appear next to their own node, including genuine zero usage', async () => {
  renderPanel()
  const nodeA = within(await screen.findByRole('article', { name: 'node-a' }))
  expect(nodeA.getByText('v1.2.3')).toBeVisible()
  expect(nodeA.getByText('linux/amd64')).toBeVisible()
  expect(nodeA.getByRole('progressbar', { name: 'CPU' })).toHaveAttribute(
    'aria-valuenow',
    '12.5'
  )
  expect(nodeA.getByRole('progressbar', { name: 'Memory' })).toHaveAttribute(
    'aria-valuenow',
    '0'
  )
  expect(
    nodeA.queryByRole('progressbar', { name: 'Storage' })
  ).not.toBeInTheDocument()
  expect(
    within(screen.getByRole('article', { name: 'node-e' })).queryByRole(
      'progressbar'
    )
  ).not.toBeInTheDocument()
})

test('resource bars reserve warning and critical colors for elevated readings', async () => {
  renderPanel()
  const node = within(await screen.findByRole('article', { name: 'node-b' }))

  const readings = [
    ['CPU', '69', '[&_[data-slot=progress-indicator]]:bg-neutral'],
    ['Memory', '70', '[&_[data-slot=progress-indicator]]:bg-warning'],
    ['Storage', '90', '[&_[data-slot=progress-indicator]]:bg-destructive'],
  ]
  for (const [name, value, indicatorTone] of readings) {
    const progress = node.getByRole('progressbar', { name })
    expect(progress).toHaveAttribute('aria-valuenow', value)
    expect(progress).toHaveClass(indicatorTone)
  }
  expect(node.getByText('69%')).not.toHaveClass('font-semibold')
  expect(node.getByText('70%')).toHaveClass(
    'font-semibold',
    'text-warning-emphasis'
  )
  expect(node.getByText('90%')).toHaveClass(
    'font-semibold',
    'text-destructive-emphasis'
  )
})

test('deleting a stale device with a display alias uses its stored node name', async () => {
  const remove = vi.spyOn(api, 'delete').mockResolvedValue({
    data: { success: true, data: { deleted_count: 1 } },
  })
  const user = userEvent.setup()
  renderPanel()
  const node = within(
    await screen.findByRole('article', { name: 'offline-edge' })
  )
  await user.click(node.getByRole('button', { name: 'Delete stale instance' }))
  const dialog = within(
    await screen.findByRole('alertdialog', { name: 'Delete stale instance' })
  )
  expect(dialog.getByText(/offline-edge/)).toBeVisible()
  expect(remove).not.toHaveBeenCalled()
  await user.click(dialog.getByRole('button', { name: 'Delete' }))
  await waitFor(() =>
    expect(remove).toHaveBeenCalledExactlyOnceWith(
      '/api/system-info/instances/node-d'
    )
  )
})

test('reformats an existing CPU measurement when the interface language changes', async () => {
  const language = createInstance()
  await language.init({
    lng: 'en',
    resources: {
      en: { translation: { CPU: 'CPU' } },
      fr: { translation: { CPU: 'CPU' } },
    },
    initAsync: false,
  })
  renderPanel(language)
  const node = within(await screen.findByRole('article', { name: 'node-a' }))
  expect(node.getByText('12.5%')).toBeVisible()
  await act(() => language.changeLanguage('fr').then(() => undefined))
  expect(node.getByText('12,5%')).toBeVisible()
  expect(node.getByRole('progressbar', { name: 'CPU' })).toHaveAttribute(
    'aria-valuenow',
    '12.5'
  )
})
