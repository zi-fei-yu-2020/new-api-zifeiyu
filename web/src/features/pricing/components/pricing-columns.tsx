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
import type { ColumnDef } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'

import { BadgeListCell, DataTableColumnHeader } from '@/components/data-table'
import { GroupBadge } from '@/components/group-badge'
import { ProviderBadge } from '@/components/provider-badge'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'

import { parseTags } from '../lib/filters'
import type { PricingModel } from '../types'
import { CachedPriceCell } from './cached-price-cell'
import { ModelBillingModeBadge } from './model-billing-mode-badge'
import { ModelIcon } from './model-icon'
import { ModelPriceCell, type ModelPriceCellOptions } from './model-price-cell'

// ----------------------------------------------------------------------------
// Pricing Table Columns
// ----------------------------------------------------------------------------

export type PricingColumnsOptions = ModelPriceCellOptions

export function usePricingColumns(
  options: PricingColumnsOptions = {},
  onModelClick?: (modelName: string) => void
): ColumnDef<PricingModel>[] {
  const { t } = useTranslation()

  return [
    // Model column
    {
      accessorKey: 'model_name',
      meta: { label: t('Model') },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Model')} />
      ),
      cell: ({ row }) => {
        const model = row.original

        return (
          <div className='flex max-w-full min-w-0 items-center gap-2'>
            <ModelIcon
              name={model.model_name}
              icon={model.icon || model.vendor_icon}
              size='sm'
            />
            {onModelClick ? (
              <Button
                type='button'
                variant='link'
                title={model.model_name}
                className='text-foreground hover:text-primary h-auto min-w-0 shrink justify-start p-0 text-start font-semibold'
                onClick={(event) => {
                  event.stopPropagation()
                  onModelClick(model.model_name)
                }}
              >
                <span className='truncate'>{model.model_name}</span>
              </Button>
            ) : (
              <span className='truncate font-semibold' title={model.model_name}>
                {model.model_name}
              </span>
            )}
          </div>
        )
      },
      size: 208,
    },

    // Price column
    {
      accessorKey: 'price',
      meta: { label: t('Price') },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('Price')} />
      ),
      cell: ({ row }) => (
        <ModelPriceCell
          model={row.original}
          options={options}
          layout='stacked'
          valueClassName='text-primary'
        />
      ),
      size: 248,
      enableSorting: false,
    },

    // Type column
    {
      accessorKey: 'quota_type',
      header: t('Type'),
      cell: ({ row }) => <ModelBillingModeBadge model={row.original} />,
      size: 112,
      enableSorting: false,
    },

    // Cached price column (Vercel AI Gateway style)
    {
      id: 'cached_price',
      header: t('Cached'),
      cell: ({ row }) => (
        <CachedPriceCell model={row.original} options={options} />
      ),
      size: 110,
      enableSorting: false,
    },

    // Vendor column
    {
      accessorKey: 'vendor_name',
      header: t('Vendor'),
      cell: ({ row }) => {
        const model = row.original
        if (!model.vendor_name) {
          return <span className='text-muted-foreground text-xs'>—</span>
        }
        return (
          <ProviderBadge
            label={model.vendor_name}
            iconKey={model.vendor_icon}
            iconSize={12}
            colorText={false}
            copyable={false}
          />
        )
      },
      size: 130,
      enableSorting: false,
    },

    // Tags column
    {
      accessorKey: 'tags',
      header: t('Tags'),
      cell: ({ row }) => {
        const tags = parseTags(row.original.tags)
        return (
          <BadgeListCell
            expandable
            max={1}
            items={tags.map((tag) => (
              <StatusBadge key={tag} label={tag} size='sm' copyable={false} />
            ))}
          />
        )
      },
      size: 140,
      enableSorting: false,
    },

    // Endpoints column
    {
      accessorKey: 'supported_endpoint_types',
      header: t('Endpoints'),
      cell: ({ row }) => {
        const endpoints = row.original.supported_endpoint_types || []
        return (
          <BadgeListCell
            expandable
            expandLabel={t('Supported endpoints')}
            max={1}
            items={endpoints.map((ep) => (
              <StatusBadge key={ep} label={ep} size='sm' copyable={false} />
            ))}
          />
        )
      },
      size: 130,
      enableSorting: false,
    },

    // Enable Groups column
    {
      accessorKey: 'enable_groups',
      header: t('Groups'),
      cell: ({ row }) => {
        const groups = row.original.enable_groups || []
        return (
          <BadgeListCell
            expandable
            expandLabel={t('Groups')}
            max={1}
            items={groups.map((group) => (
              <GroupBadge key={group} group={group} size='sm' />
            ))}
          />
        )
      },
      size: 130,
      enableSorting: false,
    },
  ]
}
