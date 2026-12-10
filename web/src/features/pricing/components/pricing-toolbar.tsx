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
import { ArrowUpDown, Check, Filter } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { DataTableViewModeToggle } from '@/components/data-table'
import {
  sideDrawerContentClassName,
  sideDrawerFormClassName,
  sideDrawerHeaderClassName,
} from '@/components/drawer-layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

import {
  getSortLabels,
  MODEL_ORDER_SORTS,
  type SortOption,
  type ViewMode,
} from '../constants'
import type { PricingModel, PricingVendor, TokenUnit } from '../types'
import { PricingSidebar } from './pricing-sidebar'

const PRICING_TOGGLE_CLASS_NAME =
  'h-auto min-h-7 min-w-0 shrink px-2 wrap-anywhere whitespace-normal aria-pressed:border-primary/25 aria-pressed:bg-secondary aria-pressed:font-semibold aria-pressed:text-secondary-foreground aria-pressed:hover:bg-secondary'

const pricingToggleGroupClassName =
  'border-border bg-background max-w-full gap-0.5 rounded-lg border p-0.5'

export interface PricingToolbarProps {
  search?: ReactNode
  filteredCount: number
  totalCount?: number
  sortBy: string
  onSortChange: (value: string) => void
  tokenUnit: TokenUnit
  onTokenUnitChange: (value: TokenUnit) => void
  showRechargePrice: boolean
  onRechargePriceChange: (value: boolean) => void
  viewMode: ViewMode
  onViewModeChange: (value: ViewMode) => void
  quotaTypeFilter: string
  endpointTypeFilter: string
  vendorFilter: string
  groupFilter: string
  tagFilter: string
  onQuotaTypeChange: (value: string) => void
  onEndpointTypeChange: (value: string) => void
  onVendorChange: (value: string) => void
  onGroupChange: (value: string) => void
  onTagChange: (value: string) => void
  vendors: PricingVendor[]
  groups: string[]
  groupRatios?: Record<string, number>
  tags: string[]
  models: PricingModel[]
  hasActiveFilters: boolean
  activeFilterCount: number
  onClearFilters: () => void
}

export function PricingToolbar(props: PricingToolbarProps) {
  const { t } = useTranslation()
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const sortLabels = getSortLabels(t)
  const sortLabel = sortLabels[props.sortBy as SortOption] || t('Sort')
  const sortEntries = Object.entries(sortLabels)
  const sortGroups = [
    {
      id: 'order',
      entries: sortEntries.filter(([value]) => MODEL_ORDER_SORTS.has(value)),
    },
    {
      id: 'other',
      entries: sortEntries.filter(([value]) => !MODEL_ORDER_SORTS.has(value)),
    },
  ]

  return (
    <div className='bg-card flex min-w-0 flex-col gap-2.5 rounded-xl border p-2.5 sm:gap-3 sm:p-3.5'>
      <div
        className={cn(
          'flex min-w-0 items-center gap-2',
          !props.search && 'lg:hidden'
        )}
      >
        {props.search && <div className='min-w-0 flex-1'>{props.search}</div>}
        <Button
          type='button'
          variant={props.activeFilterCount > 0 ? 'secondary' : 'outline'}
          size='sm'
          onClick={() => setMobileFiltersOpen(true)}
          className='h-11 max-w-[48%] min-w-0 gap-1.5 px-2.5 lg:hidden'
          title={t('Filter')}
        >
          <Filter aria-hidden='true' className='size-4' />
          <span className='min-w-0 truncate'>{t('Filter')}</span>
          {props.activeFilterCount > 0 && (
            <Badge
              variant='outline'
              className='min-w-5 justify-center px-1 text-[10px] tabular-nums'
            >
              {props.activeFilterCount}
            </Badge>
          )}
        </Button>
      </div>
      <div
        className={cn(
          'flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2',
          props.search && 'border-border/70 border-t pt-2.5'
        )}
      >
        <div className='text-muted-foreground flex min-w-0 flex-wrap items-baseline gap-x-1 text-sm'>
          <span className='text-foreground font-semibold tabular-nums'>
            {props.filteredCount.toLocaleString()}
          </span>
          <span>{props.filteredCount === 1 ? t('model') : t('models')}</span>
          {props.totalCount != null &&
            props.filteredCount !== props.totalCount && (
              <span className='text-muted-foreground text-xs tabular-nums'>
                / {props.totalCount.toLocaleString()}
              </span>
            )}
        </div>

        <div className='flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2'>
          <ToggleGroup
            value={[props.showRechargePrice ? 'recharge' : 'standard']}
            onValueChange={(values) => {
              if (values.length > 0) {
                props.onRechargePriceChange(values[0] === 'recharge')
              }
            }}
            size='sm'
            spacing={1}
            className={pricingToggleGroupClassName}
            aria-label={t('Price display mode')}
          >
            <ToggleGroupItem
              value='standard'
              className={PRICING_TOGGLE_CLASS_NAME}
            >
              {t('Standard')}
            </ToggleGroupItem>
            <ToggleGroupItem
              value='recharge'
              className={PRICING_TOGGLE_CLASS_NAME}
            >
              {t('Recharge')}
            </ToggleGroupItem>
          </ToggleGroup>
          <ToggleGroup
            value={[props.tokenUnit]}
            onValueChange={(values) => {
              if (values[0] === 'M' || values[0] === 'K') {
                props.onTokenUnitChange(values[0])
              }
            }}
            size='sm'
            spacing={1}
            className={pricingToggleGroupClassName}
            aria-label={t('Token unit')}
          >
            <ToggleGroupItem value='M' className={PRICING_TOGGLE_CLASS_NAME}>
              /1M
            </ToggleGroupItem>
            <ToggleGroupItem value='K' className={PRICING_TOGGLE_CLASS_NAME}>
              /1K
            </ToggleGroupItem>
          </ToggleGroup>

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              render={
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='h-8 max-w-full min-w-0 gap-1.5 px-2.5 text-xs'
                />
              }
            >
              <ArrowUpDown aria-hidden='true' className='size-3.5' />
              <span className='min-w-0 truncate' title={sortLabel}>
                {sortLabel}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align='end'
              className='w-56 max-w-[calc(100dvw-1.5rem)]'
            >
              {sortGroups.map((group, index) => (
                <Fragment key={group.id}>
                  {index > 0 && <DropdownMenuSeparator />}
                  <DropdownMenuGroup>
                    {group.entries.map(([value, label]) => (
                      <DropdownMenuItem
                        key={value}
                        onClick={() => props.onSortChange(value)}
                        className='items-start gap-2'
                      >
                        <Check
                          aria-hidden='true'
                          className={cn(
                            'mt-0.5 size-4 shrink-0',
                            props.sortBy === value ? 'opacity-100' : 'opacity-0'
                          )}
                        />
                        <span className='min-w-0 wrap-anywhere whitespace-normal'>
                          {label}
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </Fragment>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <DataTableViewModeToggle
            value={props.viewMode}
            onChange={props.onViewModeChange}
          />
        </div>
      </div>

      <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <SheetContent
          side='left'
          className={sideDrawerContentClassName('sm:max-w-md')}
        >
          <SheetHeader className={sideDrawerHeaderClassName()}>
            <SheetTitle>{t('Filter')}</SheetTitle>
            <SheetDescription>
              {t('Filter models by provider, group, type, endpoint, and tags.')}
            </SheetDescription>
          </SheetHeader>
          <div className={sideDrawerFormClassName('gap-0')}>
            <PricingSidebar
              embedded
              quotaTypeFilter={props.quotaTypeFilter}
              endpointTypeFilter={props.endpointTypeFilter}
              vendorFilter={props.vendorFilter}
              groupFilter={props.groupFilter}
              tagFilter={props.tagFilter}
              onQuotaTypeChange={props.onQuotaTypeChange}
              onEndpointTypeChange={props.onEndpointTypeChange}
              onVendorChange={props.onVendorChange}
              onGroupChange={props.onGroupChange}
              onTagChange={props.onTagChange}
              vendors={props.vendors}
              groups={props.groups}
              groupRatios={props.groupRatios}
              tags={props.tags}
              models={props.models}
              hasActiveFilters={props.hasActiveFilters}
              onClearFilters={props.onClearFilters}
              className='border-0 bg-transparent p-0'
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
