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
  act,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

import { requestPaymentAmount, usePayment } from '../../hooks/use-payment'
import { getMinTopupAmount } from '../../lib/payment'
import type { TopupInfo } from '../../types'
import { BepusdtPaymentStatus } from '../bepusdt-payment-status'
import { BepusdtCheckoutDialog } from '../dialogs/bepusdt-checkout-dialog'
import { PaymentConfirmDialog } from '../dialogs/payment-confirm-dialog'

afterEach(() => {
  vi.restoreAllMocks()
  useAuthStore.getState().auth.reset()
})

test('BEpusdt quotes use the dedicated endpoint and its own minimum amount', async () => {
  const post = vi
    .spyOn(api, 'post')
    .mockResolvedValue({ data: { message: 'success', data: '2.50' } })
  expect(await requestPaymentAmount(2, 'bepusdt')).toBe(2.5)
  expect(post).toHaveBeenCalledWith(
    '/api/user/bepusdt/amount',
    { amount: 2 },
    expect.anything()
  )
  const info = {
    enable_online_topup: true,
    min_topup: 10,
    enable_bepusdt_topup: true,
    bepusdt_min_topup: 1,
  } as TopupInfo
  expect(getMinTopupAmount(info)).toBe(1)
  expect(getMinTopupAmount(info, 'bepusdt')).toBe(1)
  expect(getMinTopupAmount(info, 'epay')).toBe(10)
})

test('BEpusdt confirmation identifies USD and prevents unquoted payments', () => {
  const confirm = vi.fn()
  const props = {
    open: true,
    onOpenChange: vi.fn(),
    onConfirm: confirm,
    topupAmount: 2,
    paymentAmount: 2.5,
    paymentMethod: { name: 'BEpusdt', type: 'bepusdt' },
    calculating: false,
    processing: false,
  }
  const { rerender } = render(<PaymentConfirmDialog {...props} />)
  expect(screen.getByText('2.5 USD')).toBeVisible()
  rerender(<PaymentConfirmDialog {...props} paymentAmount={0} calculating />)
  expect(screen.getByRole('button', { name: 'Confirm Payment' })).toBeDisabled()
})

test('keeps discounted payment figures and a long payment method readable in the confirmation', () => {
  const name = 'Payment-provider-with-a-long-custom-display-name'
  render(
    <PaymentConfirmDialog
      open
      onOpenChange={vi.fn()}
      onConfirm={vi.fn()}
      topupAmount={10}
      paymentAmount={8}
      paymentMethod={{ name, type: 'bepusdt' }}
      calculating={false}
      processing={false}
      discountRate={0.8}
    />
  )

  const confirmation = within(
    screen.getByRole('alertdialog', { name: 'Confirm Payment' })
  )
  expect(
    confirmation.getByText('You Pay').nextElementSibling
  ).toHaveTextContent(/8 USD.*10 USD/)
  expect(
    confirmation.getByText('You save').nextElementSibling
  ).toHaveTextContent('2 USD')
  expect(confirmation.getByText(name)).toHaveClass('wrap-anywhere')
})

test('returning from checkout waits for server confirmation and refreshes the balance once', async () => {
  useAuthStore.getState().auth.setUser({ id: 1, username: 'buyer', role: 1 })
  const get = vi
    .spyOn(api, 'get')
    .mockResolvedValueOnce({
      data: {
        success: true,
        data: { status: 'pending', order_id: 'BEP-order-1' },
      },
    })
    .mockResolvedValue({
      data: {
        success: true,
        data: { status: 'success', order_id: 'BEP-order-1' },
      },
    })
  const onPaid = vi.fn().mockResolvedValue(undefined)
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  render(
    <QueryClientProvider client={client}>
      <BepusdtPaymentStatus orderID='BEP-order-1' onPaid={onPaid} />
    </QueryClientProvider>
  )
  await waitFor(() => expect(get).toHaveBeenCalledTimes(1))
  expect(onPaid).not.toHaveBeenCalled()
  const alert = within(screen.getByRole('alert'))
  const waiting = alert.getByText('Waiting for BEpusdt payment confirmation.')
  expect(waiting).toBeVisible()
  expect(
    waiting.parentElement?.querySelector('[aria-hidden="true"]')
  ).toHaveClass('bg-warning/10')
  await userEvent.setup().click(screen.getByRole('button', { name: 'Refresh' }))
  const credited = await alert.findByText(
    'BEpusdt payment credited. Your balance has been updated.'
  )
  expect(credited).toBeVisible()
  expect(
    credited.parentElement?.querySelector('[aria-hidden="true"]')
  ).toHaveClass('bg-success/10')
  await waitFor(() => expect(onPaid).toHaveBeenCalledTimes(1))
  await client.invalidateQueries({ queryKey: ['bepusdt-payment'] })
  expect(onPaid).toHaveBeenCalledTimes(1)
})

test('a failed BEpusdt order shows a failure cue in the wallet and the open checkout', async () => {
  useAuthStore.getState().auth.setUser({ id: 1, username: 'buyer', role: 1 })
  vi.spyOn(api, 'get').mockResolvedValue({
    data: {
      success: true,
      data: { status: 'failed', order_id: 'BEP-order-1' },
    },
  })
  const onPaid = vi.fn().mockResolvedValue(undefined)
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  const { unmount } = render(
    <QueryClientProvider client={client}>
      <BepusdtPaymentStatus
        orderID='BEP-order-1'
        onPaid={onPaid}
        checkoutURL={`${window.location.origin}/pay/checkout/gateway-1`}
        checkoutOpen
        onCheckoutOpenChange={vi.fn()}
      />
    </QueryClientProvider>
  )

  try {
    const dialog = within(
      screen.getByRole('dialog', { name: 'BEpusdt checkout' })
    )
    const failed = await within(dialog.getByRole('status')).findByText(
      /BEpusdt order expired/
    )
    expect(failed).toHaveClass('text-foreground')
    expect(
      failed.parentElement?.querySelector('[aria-hidden="true"]')
    ).toHaveClass('bg-destructive/10')
    const alert = within(screen.getByRole('alert', { hidden: true }))
    expect(
      alert
        .getByText(/BEpusdt order expired/)
        .parentElement?.querySelector('[aria-hidden="true"]')
    ).toHaveClass('bg-destructive/10')
    expect(dialog.queryByRole('link', { name: 'Open in new tab' })).toBeNull()
    expect(onPaid).not.toHaveBeenCalled()
  } finally {
    unmount()
    client.clear()
  }
})

test('a late quote from another gateway cannot replace the selected BEpusdt quote', async () => {
  type QuoteResponse = { data: { message: string; data: string } }
  let resolveEpay: (response: QuoteResponse) => void = () => undefined
  let resolveBepusdt: (response: QuoteResponse) => void = () => undefined
  const epay = new Promise<QuoteResponse>((resolve) => {
    resolveEpay = resolve
  })
  const bepusdt = new Promise<QuoteResponse>((resolve) => {
    resolveBepusdt = resolve
  })
  vi.spyOn(api, 'post').mockImplementation((url) =>
    url === '/api/user/bepusdt/amount' ? bepusdt : epay
  )
  const { result } = renderHook(() => usePayment())
  let first: Promise<number>, second: Promise<number>
  act(() => {
    first = result.current.calculatePaymentAmount(1, 'alipay')
    second = result.current.calculatePaymentAmount(1, 'bepusdt')
  })
  await act(async () => {
    resolveBepusdt({ data: { message: 'success', data: '1.00' } })
    await second
  })
  expect(result.current.amount).toBe(1)
  await act(async () => {
    resolveEpay({ data: { message: 'success', data: '7.00' } })
    await first
  })
  expect(result.current.amount).toBe(1)
  expect(result.current.calculating).toBe(false)
})

test('BEpusdt creates checkout state without navigating away from the wallet', async () => {
  vi.spyOn(api, 'post').mockResolvedValue({
    data: {
      message: 'success',
      data: {
        pay_link: 'https://pay.example/pay/checkout/gateway-1',
        order_id: 'BEP-order-1',
      },
    },
  })
  const previousURL = window.location.href
  const { result } = renderHook(() => usePayment())
  await act(async () => {
    expect(await result.current.processPayment(10, 'bepusdt')).toBe(true)
  })
  expect(result.current.bepusdtCheckout).toEqual({
    orderID: 'BEP-order-1',
    paymentURL: 'https://pay.example/pay/checkout/gateway-1',
  })
  expect(window.location.href).toBe(previousURL)
})

test('BEpusdt refuses checkout responses without a trackable order ID', async () => {
  vi.spyOn(api, 'post').mockResolvedValue({
    data: {
      message: 'success',
      data: { pay_link: 'https://pay.example/pay/checkout/gateway-1' },
    },
  })
  const { result } = renderHook(() => usePayment())
  await act(async () => {
    expect(await result.current.processPayment(10, 'bepusdt')).toBe(false)
  })
  expect(result.current.bepusdtCheckout).toBeNull()
})

test('checkout dialog offers a fallback and replaces the frame after server-confirmed payment', async () => {
  const onOpenChange = vi.fn()
  const props = {
    open: true,
    onOpenChange,
    orderID: 'BEP-order-1',
    paymentURL: 'https://pay.example/pay/checkout/gateway-1',
    status: 'pending',
    message: 'Waiting for payment',
    refreshing: false,
    onRefresh: vi.fn(),
  }
  const { rerender } = render(<BepusdtCheckoutDialog {...props} />)
  const frame = screen.getByTitle('BEpusdt checkout')
  expect(frame).toHaveAttribute('src', props.paymentURL)
  expect(frame.getAttribute('sandbox')?.split(' ')).not.toContain(
    'allow-top-navigation'
  )
  expect(screen.getByRole('link', { name: 'Open in new tab' })).toHaveAttribute(
    'href',
    props.paymentURL
  )
  await userEvent.setup().click(screen.getByRole('button', { name: 'Refresh' }))
  expect(props.onRefresh).toHaveBeenCalledTimes(1)
  rerender(
    <BepusdtCheckoutDialog
      {...props}
      status='success'
      message='Payment credited'
    />
  )
  expect(screen.queryByTitle('BEpusdt checkout')).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Payment credited')
  await userEvent
    .setup()
    .click(
      screen.getAllByRole('button', { name: 'Close' }).at(-1) as HTMLElement
    )
  expect(onOpenChange.mock.lastCall?.[0]).toBe(false)
})

test('same-origin checkouts use the new-tab fallback instead of a script-enabled frame', () => {
  render(
    <BepusdtCheckoutDialog
      open
      onOpenChange={vi.fn()}
      orderID='BEP-order-1'
      paymentURL={`${window.location.origin}/pay/checkout/gateway-1`}
      status='pending'
      message='Waiting for payment'
      refreshing={false}
      onRefresh={vi.fn()}
    />
  )
  expect(screen.queryByTitle('BEpusdt checkout')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Open in new tab' })).toHaveAttribute(
    'target',
    '_blank'
  )
})
