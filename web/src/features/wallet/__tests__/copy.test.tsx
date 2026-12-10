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
import { createInstance } from 'i18next'
import { useState } from 'react'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { BillingHistoryDialog } from '@/features/wallet/components/dialogs/billing-history-dialog'
import en from '@/i18n/locales/en.json'
import zh from '@/i18n/locales/zh.json'
import { api } from '@/lib/api'
import { ROLE } from '@/lib/roles'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useAuthStore } from '@/stores/auth-store'

import { CreemProductsSection } from '../components/creem-products-section'
import { RechargeFormCard } from '../components/recharge-form-card'
import { SubscriptionPlansCard } from '../components/subscription-plans-card'
import { WalletStatsCard } from '../components/wallet-stats-card'
import { Wallet } from '../index'

const i18n = createInstance()

const order = {
  id: 1,
  user_id: 42,
  status: 'pending',
  amount: 10,
  money: 10,
  trade_no: 'topup-order-1',
  payment_method: 'stripe',
  create_time: 1,
} as const

beforeEach(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'zh',
    fallbackLng: false,
    nsSeparator: false,
    resources: { en, zh },
    interpolation: { escapeValue: false },
  })
})

afterEach(() => {
  useAuthStore.getState().auth.setUser(null)
})

it('keeps unavailable wallet figures blank while showing a real zero request count', async () => {
  await i18n.changeLanguage('en')
  const { rerender } = render(
    <I18nextProvider i18n={i18n}>
      <WalletStatsCard user={null} />
    </I18nextProvider>
  )
  expect(screen.getAllByText('—')).toHaveLength(3)

  rerender(
    <I18nextProvider i18n={i18n}>
      <WalletStatsCard
        user={{
          id: 7,
          username: 'test-user',
          quota: 0,
          used_quota: 0,
          request_count: 0,
          aff_quota: 0,
          aff_history_quota: 0,
          aff_count: 0,
          group: 'default',
        }}
      />
    </I18nextProvider>
  )
  expect(screen.queryByText('—')).not.toBeInTheDocument()
  expect(
    screen.getByText('API Requests').closest('dt')?.nextElementSibling
  ).toHaveTextContent(/^0$/)
})

it('moves keyboard focus from the wallet overview to the recharge section and exposes the selected amount', async () => {
  await i18n.changeLanguage('en')
  const user = userEvent.setup()
  const currentUrl = window.location.href
  const responses: Record<string, unknown> = {
    '/api/user/self': { id: 7, quota: 500_000, used_quota: 250_000 },
    '/api/user/topup/info': {
      enable_online_topup: true,
      enable_stripe_topup: false,
      pay_methods: [{ type: 'alipay', name: 'Alipay' }],
      min_topup: 1,
      stripe_min_topup: 1,
      amount_options: [20],
    },
    '/api/user/topup/self': { items: [], total: 0 },
    '/api/user/aff': 'referral-code',
    '/api/subscription/plans': [],
    '/api/subscription/self': { subscriptions: [], all_subscriptions: [] },
  }
  vi.spyOn(api, 'get').mockImplementation(async (url) => ({
    data: { success: true, data: responses[url.split('?')[0]] },
  }))
  vi.spyOn(api, 'post').mockResolvedValue({
    data: { message: 'success', data: '1.00' },
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  client.setQueryData(STATUS_QUERY_KEY, { price: 1 })
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <Wallet />
      </I18nextProvider>
    </QueryClientProvider>
  )

  try {
    await screen.findByText('Choose an amount and payment method')
    const recharge = screen.getByRole('region', { name: 'Add Funds' })
    const addFunds = screen.getByRole('button', { name: 'Add Funds' })
    addFunds.focus()
    await user.keyboard('{Enter}')

    expect(recharge).toHaveFocus()
    expect(window.location.href).toBe(currentUrl)

    const preset = within(recharge).getByRole('button', { name: /^20/ })
    expect(preset).toHaveAttribute('aria-pressed', 'false')
    await user.tab()
    expect(preset).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(preset).toHaveAttribute('aria-pressed', 'true')
    expect(
      within(recharge).getByRole('spinbutton', { name: 'Custom Amount' })
    ).toHaveValue(20)
  } finally {
    unmount()
    client.clear()
  }
})

it('translates billing history statuses and updates them when the language changes', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: {
        total: 3,
        items: ['success', 'pending', 'expired'].map((status, id) => ({
          id,
          status,
          amount: 10,
          money: 10,
          trade_no: `order-${id}`,
          payment_method: 'stripe',
          create_time: 1,
        })),
      },
    },
  })
  render(
    <I18nextProvider i18n={i18n}>
      <BillingHistoryDialog open onOpenChange={vi.fn()} />
    </I18nextProvider>
  )
  await screen.findByText('order-0')
  for (const label of ['成功', '待确认', '已过期']) {
    expect(screen.getByText(label)).toBeVisible()
  }
  await act(() => i18n.changeLanguage('en'))
  for (const label of ['Success', 'Pending', 'Expired']) {
    expect(screen.getByText(label)).toBeVisible()
  }
})

it('keeps the quote with selectable recharge channels and leaves the higher minimum enforced', async () => {
  await i18n.changeLanguage('en')
  const user = userEvent.setup()
  const onPaymentMethodSelect = vi.fn()
  const alipay = { type: 'alipay', name: 'Alipay', min_topup: 1 }
  render(
    <I18nextProvider i18n={i18n}>
      <RechargeFormCard
        topupInfo={{
          enable_online_topup: true,
          enable_stripe_topup: true,
          pay_methods: [
            alipay,
            { type: 'stripe', name: 'Stripe', min_topup: 25 },
          ],
          min_topup: 1,
          stripe_min_topup: 25,
          amount_options: [],
          discount: {},
        }}
        presetAmounts={[]}
        selectedPreset={null}
        topupAmount={10}
        paymentAmount={9.75}
        calculating={false}
        paymentLoading={null}
        redemptionCode=''
        redeeming={false}
        onSelectPreset={vi.fn()}
        onTopupAmountChange={vi.fn()}
        onPaymentMethodSelect={onPaymentMethodSelect}
        onRedemptionCodeChange={vi.fn()}
        onRedeem={vi.fn()}
      />
    </I18nextProvider>
  )

  const payment = within(screen.getByRole('region', { name: 'Payment Method' }))
  expect(
    payment.getByText('Amount to pay:').nextElementSibling
  ).toHaveTextContent('9.75')
  expect(payment.getByRole('button', { name: /Stripe.*25/ })).toBeDisabled()
  expect(payment.getByText('Minimum: 25')).toBeVisible()
  await user.click(payment.getByRole('button', { name: 'Alipay' }))
  expect(onPaymentMethodSelect).toHaveBeenCalledExactlyOnceWith(alipay)
})

it('allows keyboard selection of a Creem product with a long name and keeps its quoted currency', async () => {
  await i18n.changeLanguage('en')
  const user = userEvent.setup()
  const onProductSelect = vi.fn()
  const product = {
    productId: 'creem-package',
    name: 'credit-package-for-extended-usage-with-a-long-name',
    price: 12.5,
    quota: 20,
    currency: 'EUR' as const,
  }
  render(
    <I18nextProvider i18n={i18n}>
      <CreemProductsSection
        products={[product]}
        onProductSelect={onProductSelect}
      />
    </I18nextProvider>
  )

  const option = screen.getByRole('button', {
    name: /credit-package-for-extended/,
  })
  expect(within(option).getByText('€12.50')).toBeVisible()
  expect(within(option).getByText(product.name)).toHaveClass('wrap-anywhere')
  await user.tab()
  expect(option).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(onProductSelect).toHaveBeenCalledExactlyOnceWith(product)
})

it('shows the BEpusdt payment in USD next to the credited amount in the same bill', async () => {
  await i18n.changeLanguage('en')
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: {
        total: 1,
        items: [
          {
            ...order,
            money: 7.25,
            payment_provider: 'bepusdt',
            payment_method: 'bepusdt',
          },
        ],
      },
    },
  })
  render(
    <I18nextProvider i18n={i18n}>
      <BillingHistoryDialog open onOpenChange={vi.fn()} />
    </I18nextProvider>
  )

  const row = within(await screen.findByRole('listitem'))
  expect(row.getByText('BEpusdt')).toBeVisible()
  expect(row.getByText('Payment').nextElementSibling).toHaveTextContent(
    '7.25 USD'
  )
  expect(
    row.getByText('Topup Amount').nextElementSibling
  ).not.toHaveTextContent('7.25 USD')
})

it('isolates record scrolling from the filters and pagination and falls back to scrolling the popup on very short screens', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: {
        total: 27,
        items: [order],
      },
    },
  })
  render(
    <I18nextProvider i18n={i18n}>
      <BillingHistoryDialog open onOpenChange={vi.fn()} />
    </I18nextProvider>
  )
  await screen.findByText(order.trade_no)
  const dialog = screen.getByRole('dialog')
  const list = screen.getByTestId('billing-history-list')
  const pagination = within(dialog).getByRole('navigation')
  expect(dialog).toHaveClass(
    'overflow-hidden',
    '[@media(max-height:22rem)]:overflow-y-auto'
  )
  expect(dialog).toHaveClass('w-[calc(100%-2rem)]')
  expect(list).toHaveClass(
    'min-h-0',
    'flex-1',
    'overflow-y-auto',
    '[@media(max-height:22rem)]:overflow-visible'
  )
  expect(list).toHaveAttribute('tabindex', '0')
  expect(list.parentElement).toBe(dialog)
  expect(list).not.toContainElement(pagination)
  expect(list).not.toContainElement(within(dialog).getByRole('textbox'))
})

it.each([
  { role: ROLE.USER, admin: false, endpoint: '/api/user/topup/self' },
  { role: ROLE.ADMIN, admin: true, endpoint: '/api/user/topup' },
])(
  'keeps the long order number and its controls usable for role $role',
  async ({ role, admin, endpoint }) => {
    await i18n.changeLanguage('en')
    useAuthStore.getState().auth.setUser({ id: 7, username: 'tester', role })
    const user = userEvent.setup()
    const tradeNo = `topup-${'0123456789abcdef'.repeat(10)}`
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        success: true,
        data: { total: 1, items: [{ ...order, trade_no: tradeNo }] },
      },
    })
    render(
      <I18nextProvider i18n={i18n}>
        <BillingHistoryDialog open onOpenChange={vi.fn()} />
      </I18nextProvider>
    )
    const orderNumber = await screen.findByText(tradeNo)
    expect(get).toHaveBeenCalledWith(`${endpoint}?p=1&page_size=10`)
    expect(orderNumber).toHaveClass('min-w-0', 'truncate')
    expect(orderNumber.parentElement).toHaveClass('min-w-0', 'flex-1')
    expect(screen.getByText('Pending')).toBeVisible()
    expect(Boolean(screen.queryByText('User ID: 42'))).toBe(admin)
    expect(
      Boolean(screen.queryByRole('button', { name: 'Complete Order' }))
    ).toBe(admin)

    await user.click(screen.getByRole('button', { name: 'Copy to clipboard' }))
    expect(await navigator.clipboard.readText()).toBe(tradeNo)
  }
)

it('opens Order History from the loading balance card and restores keyboard focus after paging', async () => {
  await i18n.changeLanguage('en')
  const user = userEvent.setup()
  const nextOrder = { ...order, id: 2, trade_no: 'topup-order-11' }
  const get = vi.spyOn(api, 'get').mockImplementation((url) =>
    Promise.resolve({
      data: {
        success: true,
        data: { total: 11, items: [url.includes('p=2') ? nextOrder : order] },
      },
    })
  )
  function History() {
    const [open, setOpen] = useState(false)
    return (
      <WalletStatsCard
        user={null}
        loading
        action={<BillingHistoryDialog open={open} onOpenChange={setOpen} />}
      />
    )
  }
  render(
    <I18nextProvider i18n={i18n}>
      <History />
    </I18nextProvider>
  )

  const trigger = screen.getByRole('button', { name: 'Order History' })
  await user.tab()
  expect(trigger).toHaveFocus()
  await user.keyboard('{Enter}')
  await screen.findByText(order.trade_no)
  const next = screen.getByRole('button', { name: 'Go to next page' })
  await waitFor(() =>
    expect(
      screen.getByRole('heading', { name: 'Billing History' })
    ).toHaveFocus()
  )
  for (const control of [
    screen.getByRole('textbox', { name: 'Search by order number...' }),
    screen.getByRole('combobox', { name: 'Rows per page' }),
    screen.getByRole('region', { name: 'Billing History' }),
    screen.getByRole('button', { name: 'Copy to clipboard' }),
    screen.getByRole('button', { name: 'Go to previous page' }),
    next,
  ]) {
    await user.tab()
    expect(control).toHaveFocus()
  }
  const list = screen.getByTestId('billing-history-list')
  list.scrollTop = 240
  await user.keyboard('{Enter}')
  expect(await screen.findByText(nextOrder.trade_no)).toBeVisible()
  expect(get).toHaveBeenLastCalledWith('/api/user/topup/self?p=2&page_size=10')
  expect(screen.getByTestId('billing-history-list').scrollTop).toBe(0)
  expect(next).toHaveAttribute('aria-disabled', 'true')
  expect(next).toHaveFocus()
  await user.keyboard('{Escape}')
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  )
  await waitFor(() => expect(trigger).toHaveFocus())
})

it('keeps the current subscription allowance and a reached purchase limit visible together', async () => {
  await i18n.changeLanguage('en')
  const endTime = Date.UTC(2099, 2, 1) / 1000
  const plan = {
    id: 5,
    title: 'Research plan',
    subtitle: 'Monthly allowance for reviewing large collections',
    price_amount: 12,
    duration_unit: 'month',
    duration_value: 1,
    quota_reset_period: 'daily',
    max_purchase_per_user: 1,
    total_amount: 1_000_000,
  }
  const subscribed = {
    subscription: {
      id: 4,
      plan_id: plan.id,
      status: 'active',
      end_time: endTime,
      amount_total: 1_000_000,
      amount_used: 250_000,
    },
  }
  const expired = {
    subscription: {
      ...subscribed.subscription,
      id: 3,
      end_time: Date.UTC(2025, 2, 1) / 1000,
    },
  }
  vi.spyOn(api, 'get').mockImplementation(async (url) => ({
    data: {
      success: true,
      data:
        url === '/api/subscription/plans'
          ? [{ plan }]
          : {
              subscriptions: [subscribed],
              all_subscriptions: [subscribed, expired],
            },
    },
  }))
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } })
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <SubscriptionPlansCard topupInfo={null} />
      </I18nextProvider>
    </QueryClientProvider>
  )

  try {
    const owned = within(
      await screen.findByRole('list', { name: 'My Subscriptions' })
    )
    expect(
      owned.getByRole('heading', { name: /Research plan.*#4/ })
    ).toBeVisible()
    expect(
      owned
        .getByText('Active')
        .closest('[data-slot="status-badge"]')
        ?.querySelector('[aria-hidden="true"]')
    ).toHaveClass('bg-success')
    expect(
      owned
        .getByText('Expired')
        .closest('[data-slot="status-badge"]')
        ?.querySelector('[aria-hidden="true"]')
    ).toHaveClass('bg-warning')
    expect(owned.getByRole('progressbar', { name: 'Used' })).toHaveAttribute(
      'aria-valuenow',
      '25'
    )
    expect(
      screen.getByRole('combobox', { name: 'Billing Source' })
    ).toHaveTextContent('Subscription First')
    const offers = within(
      screen.getByRole('region', { name: 'Subscription Plans' })
    )
    expect(offers.getByText(plan.subtitle)).toBeVisible()
    expect(offers.getByText('$12.00')).toBeVisible()
    expect(offers.getByRole('button', { name: 'Limit Reached' })).toBeDisabled()
  } finally {
    unmount()
    client.clear()
  }
})

it('keeps history open when the page size menu closes and resets the page when a size is chosen', async () => {
  await i18n.changeLanguage('en')
  const user = userEvent.setup()
  const onOpenChange = vi.fn()
  const get = vi.spyOn(api, 'get').mockResolvedValue({
    data: { success: true, data: { total: 27, items: [order] } },
  })
  render(
    <I18nextProvider i18n={i18n}>
      <BillingHistoryDialog open onOpenChange={onOpenChange} />
    </I18nextProvider>
  )
  const next = await screen.findByRole('button', { name: 'Go to next page' })
  await user.click(next)
  await waitFor(() =>
    expect(get).toHaveBeenLastCalledWith(
      '/api/user/topup/self?p=2&page_size=10'
    )
  )
  const size = screen.getByRole('combobox', { name: 'Rows per page' })
  await user.click(size)
  await screen.findByRole('listbox')
  await user.keyboard('{Escape}')
  await waitFor(() =>
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  )
  expect(screen.getByRole('dialog', { name: 'Billing History' })).toBeVisible()
  expect(onOpenChange).not.toHaveBeenCalled()

  await user.click(size)
  await user.click(await screen.findByRole('option', { name: '20 / page' }))
  await waitFor(() =>
    expect(get).toHaveBeenLastCalledWith(
      '/api/user/topup/self?p=1&page_size=20'
    )
  )
  expect(size).toHaveTextContent('20 / page')
})

it('closes only the nested completion prompt on Escape and returns to the pending order action', async () => {
  await i18n.changeLanguage('en')
  useAuthStore
    .getState()
    .auth.setUser({ id: 7, username: 'admin', role: ROLE.ADMIN })
  const user = userEvent.setup()
  const onOpenChange = vi.fn()
  vi.spyOn(api, 'get').mockResolvedValue({
    data: { success: true, data: { total: 1, items: [order] } },
  })
  const post = vi.spyOn(api, 'post')
  render(
    <I18nextProvider i18n={i18n}>
      <BillingHistoryDialog open onOpenChange={onOpenChange} />
    </I18nextProvider>
  )

  const complete = await screen.findByRole('button', { name: 'Complete Order' })
  await user.click(complete)
  const prompt = await screen.findByRole('alertdialog', {
    name: 'Complete Order',
  })
  expect(prompt).toHaveAttribute('data-nested')
  await user.keyboard('{Escape}')
  await waitFor(() => expect(prompt).not.toBeInTheDocument())
  expect(screen.getByRole('dialog', { name: 'Billing History' })).toBeVisible()
  expect(onOpenChange).not.toHaveBeenCalled()
  await waitFor(() => expect(complete).toHaveFocus())
  expect(post).not.toHaveBeenCalled()
})

it('returns focus to the order history list when completion removes the pending order action', async () => {
  await i18n.changeLanguage('en')
  useAuthStore
    .getState()
    .auth.setUser({ id: 7, username: 'admin', role: ROLE.ADMIN })
  const user = userEvent.setup()
  vi.spyOn(api, 'get')
    .mockResolvedValueOnce({
      data: { success: true, data: { total: 1, items: [order] } },
    })
    .mockResolvedValueOnce({
      data: {
        success: true,
        data: { total: 1, items: [{ ...order, status: 'success' }] },
      },
    })
  const post = vi
    .spyOn(api, 'post')
    .mockResolvedValue({ data: { success: true } })
  render(
    <I18nextProvider i18n={i18n}>
      <BillingHistoryDialog open onOpenChange={vi.fn()} />
    </I18nextProvider>
  )
  await user.click(
    await screen.findByRole('button', { name: 'Complete Order' })
  )
  const prompt = await screen.findByRole('alertdialog', {
    name: 'Complete Order',
  })
  await user.click(within(prompt).getByRole('button', { name: 'Confirm' }))
  await screen.findByText('Success')
  await waitFor(() => expect(prompt).not.toBeInTheDocument())
  expect(post).toHaveBeenCalledWith('/api/user/topup/complete', {
    trade_no: order.trade_no,
  })
  await waitFor(() =>
    expect(
      screen.getByRole('region', { name: 'Billing History' })
    ).toHaveFocus()
  )
})

it.each([
  { priceRatio: 7.3, paid: '584', saved: '146', full: '146' },
  { priceRatio: 0.000123, paid: '0.0098', saved: '0.0025', full: '0.0025' },
])(
  'translates recharge presets and minimum amount without changing precision at price ratio $priceRatio',
  async ({ priceRatio, paid, saved, full }) => {
    render(
      <I18nextProvider i18n={i18n}>
        <RechargeFormCard
          topupInfo={{
            enable_online_topup: true,
            enable_stripe_topup: false,
            pay_methods: [],
            min_topup: 1,
            stripe_min_topup: 1,
            amount_options: [100, 20],
            discount: {},
          }}
          presetAmounts={[{ value: 100, discount: 0.8 }, { value: 20 }]}
          selectedPreset={null}
          topupAmount={1}
          paymentAmount={priceRatio}
          priceRatio={priceRatio}
          calculating={false}
          paymentLoading={null}
          redemptionCode=''
          redeeming={false}
          onSelectPreset={vi.fn()}
          onTopupAmountChange={vi.fn()}
          onPaymentMethodSelect={vi.fn()}
          onRedemptionCodeChange={vi.fn()}
          onRedeem={vi.fn()}
        />
      </I18nextProvider>
    )
    expect(screen.getByRole('button', { name: /^100 / })).toHaveTextContent(
      `优惠 20% 支付 ${paid} • 节省 ${saved}`
    )
    expect(screen.getByRole('button', { name: /^20 / })).toHaveTextContent(
      `支付 ${full}`
    )
    expect(screen.getByPlaceholderText('最低 1')).toBeVisible()
    await act(() => i18n.changeLanguage('en'))
    expect(screen.getByRole('button', { name: /^100 / })).toHaveTextContent(
      `20% OFF Pay ${paid} • Save ${saved}`
    )
    expect(screen.getByRole('button', { name: /^20 / })).toHaveTextContent(
      `Pay ${full}`
    )
    expect(screen.getByPlaceholderText('Minimum 1')).toBeVisible()
  }
)
