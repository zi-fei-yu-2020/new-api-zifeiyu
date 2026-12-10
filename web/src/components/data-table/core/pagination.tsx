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
import type { Table } from '@tanstack/react-table'
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  ChevronsLeft as DoubleArrowLeftIcon,
  ChevronsRight as DoubleArrowRightIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber } from '@/lib/format'
import { cn, getPageNumbers } from '@/lib/utils'

type DataTablePaginationProps<TData> = {
  table: Table<TData>
  compact?: boolean
  showVisibleRows?: boolean
}

const PAGE_SIZE_OPTIONS = [10, 20, 30, 40, 50, 100] as const
const PAGE_SIZE_SELECT_ITEMS = PAGE_SIZE_OPTIONS.map((pageSize) => ({
  value: `${pageSize}`,
  label: pageSize,
}))

export function DataTablePagination<TData>({
  table,
  compact = false,
  showVisibleRows,
}: DataTablePaginationProps<TData>) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const pagination = table.getState().pagination
  const currentPage = pagination.pageIndex + 1
  const pageSize = pagination.pageSize
  const totalPages = table.getPageCount()
  const totals = (
    <div
      aria-live='polite'
      className='text-muted-foreground flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 text-sm leading-normal'
    >
      {showVisibleRows && (
        <span className='whitespace-nowrap'>
          {t('Visible')}{' '}
          <span className='text-foreground font-semibold tabular-nums'>
            {formatNumber(table.getRowModel().rows.length, locale)}
          </span>
        </span>
      )}
      <span className='whitespace-nowrap'>
        {t('Total:')}{' '}
        <span className='text-foreground font-semibold tabular-nums'>
          {formatNumber(table.getRowCount(), locale)}
        </span>
      </span>
    </div>
  )
  const pageNumbers = getPageNumbers(currentPage, totalPages)
  const pageItems = pageNumbers.map((page, index) => ({
    page,
    key: page === '...' ? `gap-after-${pageNumbers[index - 1]}` : String(page),
  }))

  if (compact) {
    return (
      <nav
        aria-label={t('Page')}
        className='flex w-full min-w-0 flex-wrap items-center justify-between gap-2 text-sm'
      >
        {totals}
        <div className='flex items-center gap-2'>
          <Button
            variant='outline'
            size='icon'
            className='size-10'
            aria-label={t('Go to previous page')}
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeftIcon />
          </Button>
          <span
            className='text-foreground font-medium tabular-nums'
            aria-live='polite'
          >
            {formatNumber(currentPage, locale)} /{' '}
            {formatNumber(Math.max(1, totalPages), locale)}
          </span>
          <Button
            variant='outline'
            size='icon'
            className='size-10'
            aria-label={t('Go to next page')}
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </nav>
    )
  }

  return (
    <nav
      aria-label={t('Page')}
      className='@container/pagination flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2'
    >
      {totals}
      <div className='ms-auto flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-2'>
        <div className='flex shrink-0 items-center gap-1.5 @lg/pagination:gap-2'>
          <span className='text-muted-foreground hidden text-sm leading-normal font-medium @2xl/pagination:inline'>
            {t('Rows per page')}
          </span>
          <Select
            items={PAGE_SIZE_SELECT_ITEMS}
            value={`${pageSize}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value))
            }}
          >
            <SelectTrigger
              aria-label={t('Rows per page')}
              className='w-16 font-medium tabular-nums'
            >
              <SelectValue placeholder={pageSize} />
            </SelectTrigger>
            <SelectContent side='top' alignItemWithTrigger={false}>
              <SelectGroup>
                {PAGE_SIZE_OPTIONS.map((pageSize) => (
                  <SelectItem
                    key={pageSize}
                    value={`${pageSize}`}
                    className='tabular-nums'
                  >
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className='flex min-w-0 flex-wrap items-center justify-end gap-0.5'>
          <Button
            variant='ghost'
            className='text-muted-foreground hover:text-foreground disabled:text-muted-foreground/50 size-8 p-0 @max-lg/pagination:hidden'
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <span className='sr-only'>{t('Go to first page')}</span>
            <DoubleArrowLeftIcon aria-hidden='true' />
          </Button>
          <Button
            variant='ghost'
            className='text-muted-foreground hover:text-foreground disabled:text-muted-foreground/50 size-8 p-0'
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <span className='sr-only'>{t('Go to previous page')}</span>
            <ChevronLeftIcon aria-hidden='true' />
          </Button>

          {pageItems.map(({ page: pageNumber, key }) => (
            <div key={key} className='flex items-center'>
              {typeof pageNumber === 'string' ? (
                <span className='text-muted-foreground px-1' aria-hidden='true'>
                  …
                </span>
              ) : (
                <Button
                  variant={currentPage === pageNumber ? 'secondary' : 'ghost'}
                  aria-label={t('Go to page {{page}}', {
                    page: formatNumber(pageNumber, locale),
                  })}
                  aria-current={currentPage === pageNumber ? 'page' : undefined}
                  className={cn(
                    'h-8 min-w-8 px-2 tabular-nums',
                    currentPage === pageNumber
                      ? 'font-semibold'
                      : 'text-foreground'
                  )}
                  onClick={() => table.setPageIndex(pageNumber - 1)}
                >
                  {formatNumber(pageNumber, locale)}
                </Button>
              )}
            </div>
          ))}

          <Button
            variant='ghost'
            className='text-muted-foreground hover:text-foreground disabled:text-muted-foreground/50 size-8 p-0'
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <span className='sr-only'>{t('Go to next page')}</span>
            <ChevronRightIcon aria-hidden='true' />
          </Button>
          <Button
            variant='ghost'
            className='text-muted-foreground hover:text-foreground disabled:text-muted-foreground/50 size-8 p-0 @max-lg/pagination:hidden'
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <span className='sr-only'>{t('Go to last page')}</span>
            <DoubleArrowRightIcon aria-hidden='true' />
          </Button>
        </div>
      </div>
    </nav>
  )
}
