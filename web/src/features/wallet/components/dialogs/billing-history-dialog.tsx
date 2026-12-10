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
import { ChevronLeft, ChevronRight, Receipt, Search } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'

import { useBillingHistory } from '../../hooks/use-billing-history'
import { BillingHistoryRecord } from './billing-history-record'

interface BillingHistoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function BillingHistoryDialog(props: BillingHistoryDialogProps) {
  const { t } = useTranslation()
  const {
    records,
    total,
    page,
    pageSize,
    keyword,
    loading,
    completing,
    isAdmin,
    handlePageChange,
    handlePageSizeChange,
    handleSearch,
    handleCompleteOrder,
  } = useBillingHistory()

  const [confirmTradeNo, setConfirmTradeNo] = useState<string | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const recordsRef = useRef<HTMLElement>(null)
  const completeTriggerRef = useRef<HTMLButtonElement>(null)
  const totalPages = Math.ceil(total / pageSize)
  const pageSizes = [
    { value: '10', label: t('10 / page') },
    { value: '20', label: t('20 / page') },
    { value: '50', label: t('50 / page') },
    { value: '100', label: t('100 / page') },
  ]

  const openConfirmation = (tradeNo: string, trigger: HTMLButtonElement) => {
    completeTriggerRef.current = trigger
    setConfirmTradeNo(tradeNo)
  }

  const confirmComplete = async () => {
    if (confirmTradeNo && (await handleCompleteOrder(confirmTradeNo))) {
      setConfirmTradeNo(null)
    }
  }

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogTrigger
        render={
          <Button
            ref={triggerRef}
            variant='outline'
            size='lg'
            className='h-auto min-h-9 max-w-full py-1 whitespace-normal'
          />
        }
      >
        <Receipt data-icon='inline-start' />
        {t('Order History')}
      </DialogTrigger>
      <DialogContent
        className='flex h-[min(44rem,var(--dialog-available-height,calc(100dvh-2rem)))] w-[calc(100%-2rem)] flex-col gap-3 overflow-hidden sm:max-w-4xl sm:p-6 [@media(max-height:22rem)]:overflow-y-auto'
        initialFocus={titleRef}
        finalFocus={triggerRef}
      >
        <DialogHeader className='shrink-0'>
          <DialogTitle
            ref={titleRef}
            tabIndex={-1}
            className='border-primary/30 focus-visible:border-primary w-fit max-w-full border-s-2 ps-2.5 text-lg font-semibold focus:outline-none forced-colors:focus-visible:outline'
          >
            {t('Billing History')}
          </DialogTitle>
          <DialogDescription>
            {t('View your topup transaction records and payment history')}
          </DialogDescription>
        </DialogHeader>

        <div
          data-testid='billing-history-filters'
          className='flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center'
        >
          <div className='relative min-w-0 flex-1'>
            <Search
              aria-hidden='true'
              className='text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2'
            />
            <Input
              aria-label={t('Search by order number...')}
              placeholder={t('Search by order number...')}
              value={keyword}
              onChange={(event) => handleSearch(event.target.value)}
              className='h-9 ps-9'
            />
          </div>
          <Select
            items={pageSizes}
            value={pageSize.toString()}
            onValueChange={(value) =>
              value !== null && handlePageSizeChange(Number.parseInt(value))
            }
          >
            <SelectTrigger
              aria-label={t('Rows per page')}
              className='h-9 w-full shrink-0 sm:w-32'
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectGroup>
                {pageSizes.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {/* A new results page must not inherit an in-progress scroll. */}
        <section
          key={`${page}:${pageSize}:${keyword}`}
          ref={recordsRef}
          data-testid='billing-history-list'
          aria-label={t('Billing History')}
          aria-busy={loading}
          tabIndex={0}
          className='ring-ring/50 min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain rounded-lg px-1 outline-none focus-visible:ring-2 [@media(max-height:22rem)]:flex-none [@media(max-height:22rem)]:overflow-visible'
        >
          {loading && (
            <div
              aria-hidden='true'
              className='border-border bg-card divide-border divide-y rounded-lg border'
            >
              {['first', 'second', 'third', 'fourth', 'fifth'].map(
                (placeholder) => (
                  <div
                    key={placeholder}
                    className='grid gap-x-5 gap-y-2.5 px-2 py-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:px-3 sm:py-4'
                  >
                    <div className='min-w-0'>
                      <div className='flex items-center justify-between gap-3'>
                        <Skeleton className='h-4 w-44 max-w-1/2' />
                        <Skeleton className='h-5 w-16' />
                      </div>
                      <Skeleton className='mt-2 h-3 w-28 max-w-full' />
                    </div>
                    <div className='border-border/70 grid grid-cols-2 gap-2 border-t pt-2.5 sm:border-0 sm:pt-1'>
                      <Skeleton className='row-span-2 h-7 w-full' />
                      <Skeleton className='ms-auto h-7 w-3/4' />
                      <Skeleton className='col-start-2 ms-auto h-3 w-1/2' />
                    </div>
                  </div>
                )
              )}
            </div>
          )}
          {!loading && records.length === 0 && (
            <EmptyState
              icon={Receipt}
              className='min-h-40'
              title={t('No billing records found')}
              description={
                keyword
                  ? t('Try adjusting your search')
                  : t('Your transaction history will appear here')
              }
            />
          )}
          {!loading && records.length > 0 && (
            <ul className='border-border bg-card divide-border divide-y rounded-lg border'>
              {records.map((record) => (
                <BillingHistoryRecord
                  key={record.id}
                  record={record}
                  isAdmin={isAdmin}
                  completing={completing}
                  onComplete={openConfirmation}
                />
              ))}
            </ul>
          )}
        </section>

        {total > 0 && (loading || records.length > 0) && (
          <Pagination
            aria-label={t('Page')}
            aria-busy={loading}
            className='shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t pt-2'
          >
            <span
              className='text-muted-foreground min-w-0 text-xs wrap-anywhere tabular-nums sm:text-sm'
              aria-live='polite'
            >
              {t('Showing')} {(page - 1) * pageSize + 1}-
              {Math.min(page * pageSize, total)} {t('of')} {total}
            </span>
            <div className='flex items-center gap-2'>
              <Button
                type='button'
                variant='outline'
                size='icon'
                aria-label={t('Go to previous page')}
                onClick={() => handlePageChange(page - 1)}
                disabled={loading || page <= 1}
                focusableWhenDisabled
              >
                <ChevronLeft />
              </Button>
              <span className='text-muted-foreground text-sm tabular-nums'>
                {page} / {totalPages}
              </span>
              <Button
                type='button'
                variant='outline'
                size='icon'
                aria-label={t('Go to next page')}
                onClick={() => handlePageChange(page + 1)}
                disabled={loading || page >= totalPages}
                focusableWhenDisabled
              >
                <ChevronRight />
              </Button>
            </div>
          </Pagination>
        )}

        <ConfirmDialog
          open={confirmTradeNo !== null}
          onOpenChange={(open) => !open && setConfirmTradeNo(null)}
          title={t('Complete Order')}
          desc={t(
            'Are you sure you want to manually complete this order? The user will be credited with the corresponding quota.'
          )}
          isLoading={completing}
          confirmText={completing ? t('Processing...') : t('Confirm')}
          handleConfirm={confirmComplete}
          className='w-[calc(100%-2rem)]'
          finalFocus={() => {
            const trigger = completeTriggerRef.current
            return trigger?.isConnected && !trigger.disabled
              ? trigger
              : recordsRef.current
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
