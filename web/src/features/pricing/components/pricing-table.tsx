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
import type { Row, PaginationState } from '@tanstack/react-table'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  DataTablePagination,
  DataTableRow,
  DataTableView,
  useDataTable,
  type DataTablePinnedColumn,
} from '@/components/data-table'

import { DEFAULT_PRICING_PAGE_SIZE, DEFAULT_TOKEN_UNIT } from '../constants'
import type { PricingModel, TokenUnit } from '../types'
import { usePricingColumns } from './pricing-columns'

const pinnedModelColumn: DataTablePinnedColumn[] = [
  {
    columnId: 'model_name',
    side: 'left',
    className: 'max-md:static max-md:border-r-0',
  },
]

export interface PricingTableProps {
  models: PricingModel[]
  isLoading?: boolean
  priceRate?: number
  usdExchangeRate?: number
  tokenUnit?: TokenUnit
  showRechargePrice?: boolean
  selectedGroup?: string
  onModelClick?: (modelName: string) => void
}

export function PricingTable(props: PricingTableProps) {
  const { t } = useTranslation()
  const {
    models,
    isLoading = false,
    priceRate = 1,
    usdExchangeRate = 1,
    tokenUnit = DEFAULT_TOKEN_UNIT,
    showRechargePrice = false,
    selectedGroup,
    onModelClick,
  } = props

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: DEFAULT_PRICING_PAGE_SIZE,
  })

  const columns = usePricingColumns(
    { tokenUnit, priceRate, usdExchangeRate, showRechargePrice, selectedGroup },
    onModelClick
  )

  const { table } = useDataTable({
    data: models,
    columns,
    pageCount: Math.ceil(models.length / pagination.pageSize),
    pagination,
    onPaginationChange: setPagination,
    manualPagination: false,
    withFilteredRowModel: false,
    withSortedRowModel: false,
    withFacetedRowModel: false,
  })

  return (
    <div className='flex min-w-0 flex-col gap-3 sm:gap-4'>
      <DataTableView
        table={table}
        isLoading={isLoading}
        emptyTitle={t('No Models Found')}
        emptyDescription={t('No models match your current filters.')}
        skeletonKeyPrefix='pricing-skeleton'
        applyHeaderSize
        tableClassName='table-fixed!'
        tableBodyClassName='[&>tr]:h-14'
        pinnedColumns={pinnedModelColumn}
        getColumnClassName={(_columnId, kind) =>
          kind === 'header' ? 'whitespace-normal' : 'py-2'
        }
        renderRow={(row: Row<PricingModel>, { getCellClassName }) => (
          <DataTableRow
            key={row.id}
            row={row}
            cellRenderColumns={columns}
            getColumnClassName={(columnId) => getCellClassName(columnId)}
            className={onModelClick ? 'cursor-pointer' : undefined}
            onClick={
              onModelClick
                ? (event) => {
                    const target = event.target
                    // The badge popover is portaled, but its clicks still bubble through the row.
                    if (
                      target instanceof Element &&
                      event.currentTarget.contains(target) &&
                      !target.closest('button, a, [role="button"]')
                    ) {
                      onModelClick(row.original.model_name)
                    }
                  }
                : undefined
            }
          />
        )}
      />

      {!isLoading && models.length > 0 && <DataTablePagination table={table} />}
    </div>
  )
}
