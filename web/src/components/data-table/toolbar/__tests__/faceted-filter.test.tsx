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

For commercial licensing, please contact support@quantumnous.com.
*/
import {
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  useReactTable,
  type ColumnFiltersState,
} from '@tanstack/react-table'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, it } from 'vitest'

import { DataTableToolbar } from '../toolbar'

const rows = [
  { name: 'Alpha', status: 1 },
  { name: 'Beta', status: 2 },
]

const options = [
  { value: '1', label: 'Enabled' },
  { value: '2', label: 'Disabled' },
]

function Fixture(props: {
  title?: string
  options?: { value: string; label: string; count?: number }[]
}) {
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const table = useReactTable({
    data: rows,
    columns: [
      { accessorKey: 'name' },
      {
        accessorKey: 'status',
        getUniqueValues: (row) => [String(row.status)],
      },
    ],
    getCoreRowModel: getCoreRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getFilteredRowModel: getFilteredRowModel(),
    state: { columnFilters },
    onColumnFiltersChange: setColumnFilters,
  })

  return (
    <DataTableToolbar
      table={table}
      filters={[
        {
          columnId: 'status',
          title: props.title ?? 'Status',
          options: props.options ?? options,
        },
      ]}
    />
  )
}

it('reflects API-key-style numeric status selections immediately', async () => {
  const user = userEvent.setup()
  render(<Fixture />)

  await user.click(screen.getByRole('button', { name: /^Status/ }))
  await user.click(screen.getByRole('option', { name: /Enabled/ }))

  expect(screen.getByRole('button', { name: /^Status Enabled/ })).toBeVisible()
  expect(screen.getByRole('option', { name: /Enabled/ })).toHaveAttribute(
    'data-filter-selected',
    'true'
  )

  await user.click(screen.getByRole('option', { name: /Disabled/ }))
  expect(
    screen.getByRole('button', { name: /^Status Enabled \/ Disabled/ })
  ).toBeVisible()
  expect(screen.getByRole('option', { name: /Disabled/ })).toHaveAttribute(
    'data-filter-selected',
    'true'
  )

  // Selection order follows the actual filter array, so Disabled is visible too.
  await user.click(screen.getByRole('option', { name: /Enabled/ }))
  expect(screen.getByRole('button', { name: /^Status Disabled/ })).toBeVisible()
})

it('bounds the filter popup and lets long labels wrap without hiding the selection', async () => {
  const user = userEvent.setup()
  const title = 'Available deployment regions'
  const option = 'production-environment-with-a-long-group-name'
  render(
    <Fixture
      title={title}
      options={[{ value: '1', label: option, count: 12048 }]}
    />
  )

  await user.click(screen.getByRole('button', { name: title }))
  const search = screen.getByRole('combobox', { name: title })
  expect(search.closest('[data-slot=input-group]')).toHaveClass(
    'border-input',
    'focus-within:border-ring'
  )
  await user.type(search, 'long-group')
  const entry = screen.getByRole('option', { name: new RegExp(option) })
  expect(entry.closest('[data-slot=popover-content]')).toHaveClass(
    'max-w-[min(var(--available-width,100dvw),calc(100dvw-1rem))]',
    'max-h-[min(var(--available-height,100dvh),24rem)]'
  )
  expect(screen.getByText(option, { selector: '[title]' })).toHaveClass(
    'wrap-anywhere'
  )
  expect(within(entry).getByText('12048')).toHaveClass(
    'shrink-0',
    'tabular-nums'
  )
  await user.click(entry)

  expect(
    screen.getByRole('button', { name: `${title} ${option}` })
  ).toBeVisible()
  expect(entry).toHaveAttribute('data-filter-selected', 'true')
})

it('shows a supplied zero count and uses the faceted count when none is supplied', async () => {
  const user = userEvent.setup()
  render(<Fixture options={[{ ...options[0], count: 0 }, options[1]]} />)
  await user.click(screen.getByRole('button', { name: /^Status/ }))
  const enabled = screen.getByRole('option', { name: /^Enabled/ })
  const disabled = screen.getByRole('option', { name: /^Disabled/ })
  expect(within(enabled).getByText('0')).toBeVisible()
  expect(within(disabled).getByText('1')).toBeVisible()
})
