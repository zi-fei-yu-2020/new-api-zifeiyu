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
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { api } from '@/lib/api'

import { SubscriptionPurchaseDialog } from '../components/dialogs/subscription-purchase-dialog'
import { subscriptionPlanSchema } from '../types'

it('keeps a long plan name readable alongside its full amount due', () => {
  const client = new QueryClient()
  const name = 'subscription-with-a-long-plan-identifier-without-spaces'
  const plan = subscriptionPlanSchema.parse({
    id: 1,
    title: name,
    price_amount: 12.5,
    duration_unit: 'month',
    duration_value: 1,
    quota_reset_period: 'never',
    enabled: true,
    sort_order: 0,
    max_purchase_per_user: 0,
    total_amount: 0,
  })

  const { unmount } = render(
    <QueryClientProvider client={client}>
      <SubscriptionPurchaseDialog open onOpenChange={vi.fn()} plan={{ plan }} />
    </QueryClientProvider>
  )

  try {
    const dialog = within(
      screen.getByRole('dialog', { name: 'Purchase Subscription' })
    )
    expect(dialog.getByText(name)).toHaveClass('wrap-anywhere')
    expect(dialog.getByText(name)).toBeVisible()
    expect(dialog.getByText('$12.50')).toBeVisible()
  } finally {
    unmount()
    client.clear()
  }
})

it('keeps the balance warning and submits the selected external method for the same plan', async () => {
  const user = userEvent.setup()
  const client = new QueryClient()
  const post = vi.spyOn(api, 'post').mockResolvedValue({
    data: { success: false, message: 'Payment request failed' },
  })
  const plan = subscriptionPlanSchema.parse({
    id: 7,
    title: 'Team',
    price_amount: 12.5,
    duration_unit: 'month',
    duration_value: 1,
    quota_reset_period: 'never',
    enabled: true,
    sort_order: 0,
    max_purchase_per_user: 0,
    total_amount: 0,
  })
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <SubscriptionPurchaseDialog
        open
        onOpenChange={vi.fn()}
        plan={{ plan }}
        userQuota={0}
        enableOnlineTopUp
        epayMethods={[
          { type: 'alipay', name: 'Alipay' },
          { type: 'wechat', name: 'Payment method with a long localized name' },
        ]}
      />
    </QueryClientProvider>
  )

  try {
    const dialog = within(
      screen.getByRole('dialog', { name: 'Purchase Subscription' })
    )
    expect(dialog.getByRole('alert')).toHaveTextContent('Insufficient balance')
    expect(
      dialog.getByRole('button', { name: 'Pay with Balance' })
    ).toBeDisabled()
    const method = dialog.getByRole('combobox', { name: 'Payment Method' })
    expect(method).toHaveValue('Alipay')
    await user.click(method)
    await user.click(
      await screen.findByRole('option', {
        name: 'Payment method with a long localized name',
      })
    )
    expect(method).toHaveValue('Payment method with a long localized name')
    await user.click(dialog.getByRole('button', { name: 'Pay' }))
    await waitFor(() =>
      expect(post).toHaveBeenCalledExactlyOnceWith(
        '/api/subscription/epay/pay',
        {
          plan_id: 7,
          payment_method: 'wechat',
        }
      )
    )
  } finally {
    unmount()
    client.clear()
  }
})
