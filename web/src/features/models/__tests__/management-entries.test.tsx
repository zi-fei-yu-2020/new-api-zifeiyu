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
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

import { Models } from '..'
import { DeploymentsTable } from '../components/deployments-table'
import { SyncWizardDialog } from '../components/dialogs/sync-wizard-dialog'
import { ModelsPrimaryButtons } from '../components/models-primary-buttons'
import { ModelsProvider, useModels } from '../components/models-provider'
import type { Deployment, Vendor } from '../types'

const clients: QueryClient[] = []

afterEach(() => {
  cleanup()
  for (const client of clients.splice(0)) client.clear()
  useAuthStore.getState().auth.reset()
})

async function renderSection(section: 'vendors' | 'deployments') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  clients.push(client)
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const root = createRootRoute()
  const authenticated = createRoute({
    getParentRoute: () => root,
    id: '_authenticated',
  })
  const models = createRoute({
    getParentRoute: () => authenticated,
    path: 'models/$section',
    component: () =>
      section === 'vendors' ? (
        <Models />
      ) : (
        <ModelsProvider>
          <DeploymentsTable />
        </ModelsProvider>
      ),
  })
  const router = createRouter({
    routeTree: root.addChildren([authenticated.addChildren([models])]),
    history: createMemoryHistory({ initialEntries: [`/models/${section}`] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

it('opens the vendor-filtered model directory from the linked-model count', async () => {
  const vendor: Vendor = {
    id: 3,
    name: 'Custom provider',
    description: 'Models for the research team',
    model_count: 2,
    status: 1,
    created_time: 1,
    updated_time: 1,
  }
  const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/api/vendors/search' || url === '/api/vendors/') {
      return { data: { success: true, data: { items: [vendor], total: 1 } } }
    }
    if (url === '/api/models/search') {
      return { data: { success: true, data: { items: [], total: 0 } } }
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  await renderSection('vendors')
  const tabs = within(screen.getByRole('tablist', { name: 'Model management' }))
  expect(
    tabs.getByRole('tab', { name: 'Vendors', selected: true })
  ).toBeVisible()
  const vendorRow = await screen.findByRole('row', { name: /Custom provider/ })
  await userEvent.click(within(vendorRow).getByRole('button', { name: '2' }))
  expect(
    await tabs.findByRole('tab', { name: 'Models', selected: true })
  ).toBeVisible()
  expect(
    await screen.findByRole('button', { name: /Vendor.*Custom provider/ })
  ).toBeVisible()
  expect(get).toHaveBeenCalledWith('/api/models/search', {
    params: expect.objectContaining({ vendor: '3', p: 1 }),
  })
})

it.each([10, 100])(
  'keeps access to sync actions for role %i in the compact menu',
  async (role) => {
    function CompactActions() {
      const { open, setOpen } = useModels()
      return (
        <>
          <ModelsPrimaryButtons compact />
          <SyncWizardDialog
            open={open === 'sync-wizard'}
            onOpenChange={(next) => {
              if (!next) setOpen(null)
            }}
          />
        </>
      )
    }
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    clients.push(client)
    useAuthStore.getState().auth.setUser({ id: 1, username: 'admin', role })
    render(
      <QueryClientProvider client={client}>
        <ModelsProvider>
          <CompactActions />
        </ModelsProvider>
      </QueryClientProvider>
    )
    const user = userEvent.setup()
    const trigger = screen.getByRole('button', { name: 'Open menu' })
    trigger.focus()
    await user.keyboard('{Enter}')
    const menu = within(await screen.findByRole('menu'))
    const pricing = menu.queryByRole('menuitem', { name: 'Sync pricing' })
    if (role === 100) {
      expect(pricing).toBeVisible()
    } else {
      expect(pricing).toBeNull()
    }
    await user.click(menu.getByRole('menuitem', { name: 'Sync metadata' }))
    expect(
      await screen.findByRole('dialog', { name: 'Sync model metadata' })
    ).toBeVisible()
  }
)

it('shows remaining capacity only for a running deployment in the mobile list', async () => {
  const originalMatchMedia = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    ...originalMatchMedia(query),
    matches: query === '(max-width: 640px)',
  }))
  const deployments: Deployment[] = [
    {
      id: 'running-1',
      container_name: 'Running cluster',
      status: 'running',
      time_remaining: '1 hour 20 minutes',
      compute_minutes_remaining: 80,
      completed_percent: 38,
      hardware_name: 'A100',
      hardware_quantity: 2,
    },
    {
      id: 'completed-2',
      container_name: 'Completed cluster',
      status: 'completed',
      time_remaining: 'completed',
      completed_percent: 100,
    },
  ]
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/api/deployments/') {
      return { data: { success: true, data: { items: deployments, total: 2 } } }
    }
    throw new Error(`Unexpected request: ${url}`)
  })
  await renderSection('deployments')
  const meter = await screen.findByRole('progressbar', {
    name: 'Time remaining',
  })
  expect(meter).toHaveAttribute('aria-valuenow', '62')
  expect(screen.getByText('62%')).toBeVisible()
  expect(screen.getByText('A100')).toBeVisible()
  expect(screen.getByText('Completed cluster')).toBeVisible()
  expect(screen.getAllByRole('progressbar')).toHaveLength(1)
})
