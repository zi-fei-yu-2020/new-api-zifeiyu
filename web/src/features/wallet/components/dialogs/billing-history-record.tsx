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
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { formatCurrencyFromUSD } from '@/lib/currency'
import { formatNumber } from '@/lib/format'

import {
  formatTimestamp,
  getPaymentMethodName,
  getStatusConfig,
} from '../../lib/billing'
import type { TopupRecord } from '../../types'

interface BillingHistoryRecordProps {
  record: TopupRecord
  isAdmin: boolean
  completing: boolean
  onComplete: (tradeNo: string, trigger: HTMLButtonElement) => void
}

export function BillingHistoryRecord(props: BillingHistoryRecordProps) {
  const { t } = useTranslation()
  const { record } = props
  const status = getStatusConfig(record.status)
  const userIdLabel = `${t('User ID')}: ${record.user_id}`

  return (
    <li className='grid min-w-0 gap-x-5 gap-y-2.5 px-2 py-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:px-3 sm:py-4'>
      <div className='min-w-0'>
        <div className='flex min-w-0 items-center gap-2'>
          <div className='flex min-w-0 flex-1 items-center gap-1'>
            <code
              className='min-w-0 truncate font-mono text-sm font-medium'
              title={record.trade_no}
            >
              {record.trade_no}
            </code>
            <CopyButton value={record.trade_no} iconClassName='size-3.5' />
          </div>
          <StatusBadge
            label={t(status.label)}
            variant={status.variant}
            className='h-auto max-w-1/2 shrink-0 [&>span:last-child]:wrap-anywhere [&>span:last-child]:whitespace-normal'
            showDot
            copyable={false}
          />
        </div>
        <div className='text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums'>
          <span className='min-w-0 wrap-anywhere'>
            {formatTimestamp(record.create_time)}
          </span>
          {props.isAdmin && record.user_id != null && (
            <CopyButton
              value={String(record.user_id)}
              aria-label={userIdLabel}
              className='h-6 w-auto max-w-full min-w-0 gap-1 px-1.5 text-xs'
              iconClassName='size-3'
            >
              <span className='truncate'>{userIdLabel}</span>
            </CopyButton>
          )}
        </div>
      </div>

      <dl className='border-border/70 grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-x-3 gap-y-1.5 border-t pt-2.5 sm:border-0 sm:pt-1'>
        <div className='row-span-2 min-w-0'>
          <dt className='text-muted-foreground text-sm wrap-anywhere'>
            {t('Payment Method')}
          </dt>
          <dd className='mt-1 font-medium wrap-anywhere'>
            {getPaymentMethodName(record.payment_method, t)}
          </dd>
        </div>
        <div className='min-w-0 text-end'>
          <dt className='text-foreground text-sm font-medium wrap-anywhere'>
            {t('Payment')}
          </dt>
          <dd className='text-foreground mt-0.5 text-base leading-tight font-semibold wrap-anywhere tabular-nums'>
            {formatNumber(record.money)}
            {record.payment_provider === 'bepusdt' && ' USD'}
          </dd>
        </div>
        <div className='col-start-2 min-w-0 text-end text-sm'>
          <dt className='text-muted-foreground wrap-anywhere'>
            {t('Topup Amount')}
          </dt>
          <dd className='text-foreground mt-0.5 font-medium wrap-anywhere tabular-nums'>
            {formatCurrencyFromUSD(record.amount, {
              digitsLarge: 2,
              digitsSmall: 2,
              abbreviate: false,
            })}
          </dd>
        </div>
      </dl>

      {props.isAdmin && record.status === 'pending' && (
        <div className='flex min-w-0 justify-end sm:col-start-2'>
          <Button
            size='sm'
            variant='outline'
            className='h-auto min-h-7 max-w-full whitespace-normal'
            onClick={(event) =>
              props.onComplete(record.trade_no, event.currentTarget)
            }
            disabled={props.completing}
          >
            {t('Complete Order')}
          </Button>
        </div>
      )}
    </li>
  )
}
