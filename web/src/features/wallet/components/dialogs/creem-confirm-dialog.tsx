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

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { formatNumber } from '@/lib/format'

import { formatCreemPrice } from '../../lib/format'
import type { CreemProduct } from '../../types'

interface CreemConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  product: CreemProduct | null
  processing: boolean
}

export function CreemConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  product,
  processing,
}: CreemConfirmDialogProps) {
  const { t } = useTranslation()

  if (!product) return null

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('Confirm Creem Purchase')}
      description={t('Review your purchase details before proceeding.')}
      contentClassName='max-sm:w-[calc(100vw-1.5rem)] sm:max-w-[425px]'
      footerClassName='grid gap-2 min-[400px]:grid-cols-2 sm:flex'
      contentHeight='auto'
      footer={
        <>
          <Button
            variant='outline'
            className='h-auto min-h-9 max-w-full py-1 whitespace-normal'
            onClick={() => onOpenChange(false)}
            disabled={processing}
          >
            {t('Cancel')}
          </Button>
          <Button
            className='h-auto min-h-9 max-w-full py-1 whitespace-normal'
            onClick={onConfirm}
            disabled={processing}
          >
            {processing && (
              <Loader2 aria-hidden='true' className='size-4 animate-spin' />
            )}
            {t('Confirm Payment')}
          </Button>
        </>
      }
    >
      <div className='flex min-w-0 flex-col gap-2'>
        <dl className='bg-primary/8 grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] items-baseline gap-3 rounded-lg p-3'>
          <div className='min-w-0'>
            <dt className='text-muted-foreground text-xs wrap-anywhere'>
              {t('Product')}
            </dt>
            <dd className='mt-1 font-semibold wrap-anywhere'>{product.name}</dd>
          </div>
          <div className='min-w-0 text-end'>
            <dt className='text-muted-foreground text-xs wrap-anywhere'>
              {t('Price')}
            </dt>
            <dd className='mt-1 text-xl font-semibold wrap-anywhere tabular-nums'>
              {formatCreemPrice(product.price, product.currency)}
            </dd>
          </div>
        </dl>
        <dl className='flex min-w-0 flex-wrap items-baseline justify-between gap-2 px-3 py-2'>
          <dt className='text-muted-foreground min-w-0 wrap-anywhere'>
            {t('Quota')}
          </dt>
          <dd className='ms-auto min-w-0 text-end font-medium wrap-anywhere tabular-nums'>
            {formatNumber(product.quota)}
          </dd>
        </dl>
      </div>
    </Dialog>
  )
}
