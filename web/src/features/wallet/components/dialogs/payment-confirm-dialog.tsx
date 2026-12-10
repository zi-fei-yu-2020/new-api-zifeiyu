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
import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { formatLocalCurrencyAmount } from '@/lib/currency'

import { DEFAULT_DISCOUNT_RATE, PAYMENT_TYPES } from '../../constants'
import { formatCurrency, getPaymentIcon } from '../../lib'
import type { PaymentMethod } from '../../types'

interface PaymentConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  topupAmount: number
  paymentAmount: number
  paymentMethod: PaymentMethod | undefined
  calculating: boolean
  processing: boolean
  discountRate?: number
  usdExchangeRate?: number
}

export function PaymentConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  topupAmount,
  paymentAmount,
  paymentMethod,
  calculating,
  processing,
  discountRate = DEFAULT_DISCOUNT_RATE,
  usdExchangeRate = 1,
}: PaymentConfirmDialogProps) {
  const { t } = useTranslation()
  const isBepusdt = paymentMethod?.type === PAYMENT_TYPES.BEPUSDT
  const hasDiscount = discountRate > 0 && discountRate < 1 && paymentAmount > 0
  const originalAmount = hasDiscount ? paymentAmount / discountRate : 0
  const discountAmount = hasDiscount ? originalAmount - paymentAmount : 0

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className='w-[calc(100%-2rem)] p-4 sm:p-6'>
        <AlertDialogHeader className='place-items-start text-start'>
          <AlertDialogTitle className='text-xl font-semibold'>
            {t('Confirm Payment')}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('Review your payment details')}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className='flex min-w-0 flex-col gap-2.5'>
          <dl>
            <div
              aria-busy={calculating}
              className='bg-primary/8 grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-3 rounded-lg p-3'
            >
              <dt className='font-medium wrap-anywhere'>{t('You Pay')}</dt>
              <dd className='flex min-w-0 flex-col items-end gap-0.5 text-end tabular-nums'>
                {calculating ? (
                  <Skeleton className='h-7 w-24 max-w-full' />
                ) : (
                  <>
                    <span className='max-w-full text-2xl leading-tight font-semibold wrap-anywhere'>
                      {formatCurrency(paymentAmount)}
                      {isBepusdt && ' USD'}
                    </span>
                    {hasDiscount && (
                      <s className='text-muted-foreground max-w-full text-xs wrap-anywhere'>
                        {formatCurrency(originalAmount)}
                        {isBepusdt && ' USD'}
                      </s>
                    )}
                  </>
                )}
              </dd>
            </div>
          </dl>

          <dl className='divide-border divide-y'>
            <div className='grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-baseline gap-3 px-3 py-2.5'>
              <dt className='text-muted-foreground wrap-anywhere'>
                {t('Topup Amount')}
              </dt>
              <dd className='min-w-0 text-end font-medium wrap-anywhere tabular-nums'>
                {formatLocalCurrencyAmount(topupAmount * usdExchangeRate, {
                  digitsLarge: 2,
                  digitsSmall: 2,
                  abbreviate: false,
                })}
              </dd>
            </div>
            {hasDiscount && !calculating && (
              <div className='grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-baseline gap-3 px-3 py-2.5'>
                <dt className='text-muted-foreground wrap-anywhere'>
                  {t('You save')}
                </dt>
                <dd className='text-success-emphasis min-w-0 text-end font-semibold wrap-anywhere tabular-nums'>
                  {formatCurrency(discountAmount)}
                  {isBepusdt && ' USD'}
                </dd>
              </div>
            )}
            <div className='grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-start gap-3 px-3 py-2.5'>
              <dt className='text-muted-foreground wrap-anywhere'>
                {t('Payment Method')}
              </dt>
              <dd className='flex min-w-0 items-start justify-end gap-1.5 text-end'>
                <span aria-hidden='true' className='mt-0.5 shrink-0'>
                  {getPaymentIcon(
                    paymentMethod?.type,
                    'h-4 w-4',
                    paymentMethod?.icon,
                    paymentMethod?.name
                  )}
                </span>
                <span className='min-w-0 font-medium wrap-anywhere'>
                  {paymentMethod?.name}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <AlertDialogFooter className='-mx-4 -mb-4 grid gap-2 min-[400px]:grid-cols-2 sm:-mx-6 sm:-mb-6 sm:flex'>
          <AlertDialogCancel
            className='h-auto min-h-9 max-w-full py-1 whitespace-normal'
            disabled={processing}
          >
            {t('Cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            className='h-auto min-h-9 max-w-full py-1 whitespace-normal'
            onClick={onConfirm}
            disabled={
              processing || (isBepusdt && (calculating || paymentAmount <= 0))
            }
          >
            {processing && (
              <Loader2 aria-hidden='true' className='size-4 animate-spin' />
            )}
            {t('Confirm Payment')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
