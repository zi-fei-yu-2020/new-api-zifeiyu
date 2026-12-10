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

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/format'

import { formatCreemPrice } from '../lib/format'
import type { CreemProduct } from '../types'

interface CreemProductsSectionProps {
  products: CreemProduct[]
  onProductSelect: (product: CreemProduct) => void
  loading?: boolean
}

export function CreemProductsSection({
  products,
  onProductSelect,
  loading,
}: CreemProductsSectionProps) {
  const { t } = useTranslation()

  if (loading) {
    return (
      <div className='grid gap-2'>
        {['first', 'second', 'third'].map((placeholder) => (
          <Skeleton key={placeholder} className='h-14 rounded-lg' />
        ))}
      </div>
    )
  }

  if (!Array.isArray(products) || products.length === 0) {
    return null
  }

  return (
    <div className='grid gap-2'>
      {products.map((product) => (
        <Button
          key={product.productId}
          type='button'
          variant='outline'
          className='grid h-auto min-h-14 min-w-0 grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] justify-between gap-3 px-3 py-2.5 text-start whitespace-normal'
          onClick={() => onProductSelect(product)}
        >
          <span className='min-w-0'>
            <span className='block font-semibold wrap-anywhere'>
              {product.name}
            </span>
            <span className='text-muted-foreground mt-0.5 block text-xs font-normal wrap-anywhere tabular-nums'>
              {t('Quota')}: {formatNumber(product.quota)}
            </span>
          </span>
          <span className='min-w-0 text-end text-base font-semibold wrap-anywhere tabular-nums'>
            {formatCreemPrice(product.price, product.currency)}
          </span>
        </Button>
      ))}
    </div>
  )
}
