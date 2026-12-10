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
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { api } from '@/lib/api'

import { Subscriptions } from '../index'
import { subscriptionPlanSchema } from '../types'

const subtitle = 'Weekly access for teams that review long transcripts'
const plan = subscriptionPlanSchema.parse({
  id: 7,
  title: 'Studio-weekly-plan-with-a-long-name',
  subtitle,
  price_amount: 12.5,
  duration_unit: 'day',
  duration_value: 7,
  quota_reset_period: 'daily',
  enabled: true,
  sort_order: 5,
  max_purchase_per_user: 0,
  total_amount: 0,
})

function renderPlans(complianceConfirmed: boolean) {
  const options = [
    {
      key: 'payment_setting.compliance_confirmed',
      value: String(complianceConfirmed),
    },
    { key: 'payment_setting.compliance_terms_version', value: 'v1' },
  ]
  vi.spyOn(api, 'get').mockImplementation(async (url) => ({
    data: {
      success: true,
      data: url === '/api/option/' ? options : [{ plan }],
    },
  }))
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  const view = render(
    <QueryClientProvider client={client}>
      <Subscriptions />
    </QueryClientProvider>
  )
  return () => {
    view.unmount()
    client.clear()
  }
}

it('places validity and quota next to price and opens confirmation for the plan being disabled', async () => {
  const user = userEvent.setup()
  const cleanup = renderPlans(true)
  const update = vi.spyOn(api, 'patch')
  try {
    const row = within(
      await screen.findByRole('row', { name: new RegExp(plan.title) })
    )
    expect(
      screen
        .getAllByRole('columnheader')
        .slice(0, 5)
        .map((header) => header.textContent)
    ).toEqual(['Plan', 'Price', 'Validity', 'Plan Quota', 'Status'])
    expect(row.getByText('7 days')).toBeVisible()
    expect(row.getByText('Daily')).toBeVisible()
    expect(row.getByText('Unlimited')).toBeVisible()
    expect(row.getByText('$12.50')).toBeVisible()
    expect(row.getByText(subtitle)).toBeVisible()
    const disable = row.getByRole('button', { name: 'Disable' })
    disable.focus()
    await user.keyboard('{Enter}')
    expect(
      await screen.findByRole('alertdialog', { name: 'Confirm disable' })
    ).toBeVisible()
    expect(update).not.toHaveBeenCalled()
  } finally {
    cleanup()
  }
})

it('keeps cycle, quota and status readable in the mobile list when plan actions are locked', async () => {
  const matchMedia = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    ...matchMedia(query),
    matches: query === '(max-width: 640px)' || matchMedia(query).matches,
  }))
  const cleanup = renderPlans(false)
  try {
    expect(await screen.findByText(plan.title)).toHaveClass('wrap-anywhere')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByText(subtitle)).toBeVisible()
    expect(screen.getByText('7 days')).toBeVisible()
    expect(screen.getByText('Daily')).toBeVisible()
    expect(screen.getByText('Unlimited')).toBeVisible()
    expect(screen.getByText('Enabled')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Disable' })).toBeDisabled()
  } finally {
    cleanup()
  }
})
