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
import type { Column } from '@tanstack/react-table'
import { defaultFilter } from 'cmdk'
import { Check as CheckIcon, ChevronDown } from 'lucide-react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

type FacetedFilterOption = {
  label: string
  value: string
  icon?: React.ComponentType<{ className?: string }>
  iconNode?: React.ReactNode
  count?: number
}

type DataTableFacetedFilterProps<TData, TValue> = {
  column?: Column<TData, TValue>
  title?: string
  options: FacetedFilterOption[]
  /** Enable single select mode (only one option can be selected at a time) */
  singleSelect?: boolean
  /**
   * Translate option labels as i18n keys. Defaults to `true`. Set `false`
   * when labels are user-defined values (for example group names) that must
   * render verbatim; translate any fixed labels before passing them in.
   */
  translateOptionLabels?: boolean
}

function DataTableFacetedFilterInner<TData, TValue>(
  props: DataTableFacetedFilterProps<TData, TValue>
) {
  const { t } = useTranslation()
  const { column, title, options } = props
  const facets = column?.getFacetedUniqueValues()
  const filterValue = Array.isArray(column?.getFilterValue())
    ? (column.getFilterValue() as unknown[])
    : []
  const selectedValues = new Set(filterValue.map(String))
  const selectedOptions = options.filter((option) =>
    selectedValues.has(option.value)
  )
  const clearLabel = t('Clear filters')
  const getOptionLabel = (label: string) =>
    props.translateOptionLabels === false ? label : t(label)

  const handleOptionSelect = (optionValue: string) => {
    const nextSelectedValues = getNextSelectedValues(
      selectedValues,
      optionValue,
      props.singleSelect ?? false
    )

    props.column?.setFilterValue(
      nextSelectedValues.length ? nextSelectedValues : undefined
    )
  }

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant='outline'
            size='sm'
            className='h-auto min-h-10 max-w-full min-w-0 gap-1.5 px-2 py-1.5 text-start text-sm leading-normal whitespace-normal sm:min-h-8'
          />
        }
      >
        {title && <span className='min-w-0 wrap-anywhere'>{title}</span>}{' '}
        {selectedValues.size > 0 && (
          <Badge
            variant='secondary'
            className='max-w-36 min-w-0 shrink px-1.5 text-xs'
          >
            <span className='min-w-0 truncate'>
              {selectedOptions
                .slice(0, 2)
                .map((option) => getOptionLabel(option.label))
                .join(' / ')}
            </span>
            {selectedValues.size > 2 && (
              <span className='shrink-0'>+{selectedValues.size - 2}</span>
            )}
          </Badge>
        )}
        <ChevronDown
          aria-hidden='true'
          className='text-muted-foreground size-3'
        />
      </PopoverTrigger>
      <PopoverContent
        className='max-h-[min(var(--available-height,100dvh),24rem)] max-w-[min(var(--available-width,100dvw),calc(100dvw-1rem))] p-0'
        align='start'
      >
        <Command
          label={title}
          filter={filterByVisibleLabel}
          className='min-h-0 rounded-lg [&>[data-slot=command-input-wrapper]]:shrink-0'
        >
          <CommandInput
            className='placeholder:text-muted-foreground leading-normal'
            placeholder={title}
          />
          <CommandList className='min-h-0 overscroll-contain'>
            <CommandEmpty>{t('No results found.')}</CommandEmpty>
            <CommandGroup>
              {props.options.map((option) => (
                <FacetedFilterOptionItem
                  key={option.value}
                  option={option}
                  label={getOptionLabel(option.label)}
                  isSelected={selectedValues.has(option.value)}
                  facetCount={facets?.get(option.value)}
                  onSelect={handleOptionSelect}
                />
              ))}
            </CommandGroup>
            {selectedValues.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    value={`clear-filters|${clearLabel}`}
                    keywords={[clearLabel]}
                    onSelect={() => props.column?.setFilterValue(undefined)}
                    className='min-h-10 justify-center text-center sm:min-h-8 [&>svg:last-child]:hidden'
                  >
                    {clearLabel}
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export const DataTableFacetedFilter =
  DataTableFacetedFilterInner as typeof DataTableFacetedFilterInner

type FacetedFilterOptionItemProps = {
  option: FacetedFilterOption
  label: string
  isSelected: boolean
  facetCount?: number
  onSelect: (optionValue: string) => void
}

function FacetedFilterOptionItem(props: FacetedFilterOptionItemProps) {
  // cmdk keys items by their trimmed value and refreshes stored keywords only
  // when that value changes. A per-instance id keeps options distinct (even
  // when labels match or are masked) and stable across reorders without
  // exposing the raw option value; the label suffix refreshes keywords when
  // the visible label changes.
  const itemId = React.useId()
  const OptionIcon = props.option.icon

  let iconElement: React.ReactNode = null
  if (props.option.iconNode) {
    iconElement = (
      <span className='text-muted-foreground flex size-4 shrink-0 items-center justify-center'>
        {props.option.iconNode}
      </span>
    )
  } else if (OptionIcon) {
    iconElement = <OptionIcon className='text-muted-foreground size-4' />
  }

  const count = props.option.count ?? (props.facetCount || undefined)

  return (
    <CommandItem
      value={`${itemId}|${props.label}`}
      keywords={[props.label]}
      onSelect={() => props.onSelect(props.option.value)}
      data-filter-selected={props.isSelected}
      className='min-h-10 leading-normal sm:min-h-8 [&>svg:last-child]:hidden'
    >
      <div
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-sm border',
          props.isSelected
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-muted-foreground/75 [&_svg]:hidden'
        )}
      >
        <CheckIcon className='size-3.5 text-current' />
      </div>
      {iconElement}
      <span className='min-w-0 flex-1 wrap-anywhere' title={props.label}>
        {props.label}
      </span>
      {count !== undefined && (
        <span className='text-muted-foreground ms-auto shrink-0 tabular-nums'>
          {count}
        </span>
      )}
    </CommandItem>
  )
}

// Item values carry an opaque id; search must match the visible label only.
const filterByVisibleLabel: NonNullable<
  React.ComponentProps<typeof Command>['filter']
> = (_value, search, keywords) =>
  defaultFilter(keywords?.join(' ') ?? '', search, [])

function getNextSelectedValues(
  selectedValues: Set<string>,
  optionValue: string,
  singleSelect: boolean
): string[] {
  if (singleSelect) {
    return selectedValues.has(optionValue) ? [] : [optionValue]
  }

  const nextSelectedValues = new Set(selectedValues)
  if (nextSelectedValues.has(optionValue)) {
    nextSelectedValues.delete(optionValue)
  } else {
    nextSelectedValues.add(optionValue)
  }

  return [...nextSelectedValues]
}
