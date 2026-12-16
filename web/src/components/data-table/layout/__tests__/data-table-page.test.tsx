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
import {
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { StatusBadge } from '@/components/status-badge'
import { Input } from '@/components/ui/input'

import { DISABLED_ROW_DESKTOP, DISABLED_ROW_MOBILE } from '../../index'
import { DataTableBulkActions } from '../../toolbar/bulk-actions'
import { DataTablePage } from '../data-table-page'

const rows = [
  { name: 'Primary', disabled: false },
  { name: 'Suspended', disabled: true },
]
const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) =>
      row.original.disabled ? (
        <StatusBadge
          label={row.original.name}
          variant='danger'
          copyable={false}
        />
      ) : (
        row.original.name
      ),
  },
]

function Fixture(props: {
  cardView?: boolean
  heading?: string
  toolbar?: React.ReactNode
  integrated?: boolean
  isFetching?: boolean
}) {
  const tableColumns = props.heading
    ? [{ ...columns[0], header: props.heading }]
    : columns
  const table = useReactTable({
    data: rows,
    columns: tableColumns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <DataTablePage
      table={table}
      columns={tableColumns}
      integrated={props.integrated}
      isFetching={props.isFetching}
      showPagination={props.integrated ?? false}
      enableCardView={props.cardView}
      defaultViewMode='table'
      pinnedColumns={[{ columnId: 'name', side: 'left' }]}
      tableHeaderClassName='bg-secondary'
      toolbar={props.toolbar}
      toolbarProps={{
        searchPlaceholder: 'Filter channels',
        expandable: <Input aria-label='Filter by region' />,
      }}
      mobileProps={{ enableRowSelection: true }}
      showMobileBulkActions={props.integrated}
      bulkActions={
        props.integrated && (
          <DataTableBulkActions
            table={table}
            entityName='channel'
            placement='inline'
          />
        )
      }
      getRowClassName={(row, { isMobile }) => {
        if (!row.original.disabled) return undefined
        return isMobile ? DISABLED_ROW_MOBILE : DISABLED_ROW_DESKTOP
      }}
    />
  )
}

it.each(['table', 'card'] as const)(
  'keeps visible %s rows at the same contrast during a background refresh',
  async (view) => {
    const user = userEvent.setup()
    const { rerender } = render(<Fixture integrated cardView />)
    if (view === 'card') {
      await user.click(screen.getByRole('button', { name: 'Card view' }))
    }

    const row = screen.getByText('Suspended')
    rerender(<Fixture integrated cardView isFetching />)

    const busy = row.closest('[aria-busy=true]')
    expect(busy).toContainElement(row)
    expect(row).toBeVisible()
    expect(row.closest('.opacity-60')).toBeNull()

    rerender(<Fixture integrated cardView />)

    expect(screen.getByText('Suspended')).toBe(row)
    expect(row.closest('[aria-busy=true]')).toBeNull()
  }
)

it('keeps the shared desktop toolbar above the sticky table scroll region', () => {
  render(<Fixture />)

  const filter = screen.getByPlaceholderText('Filter channels')
  const table = screen.getByRole('table')
  const surface = filter.closest('[data-slot=data-table-surface]')
  expect(surface).toContainElement(table)
  expect(table.parentElement).toHaveClass('overflow-auto')
  expect(table.parentElement).not.toContainElement(filter)
  expect(
    screen.getByRole('columnheader', { name: 'Name' }).closest('thead')
  ).toHaveClass('sticky', 'top-0')
})

it('keeps the pinned column on the custom header surface', () => {
  render(<Fixture integrated />)

  const heading = screen.getByRole('columnheader', { name: 'Name' })
  expect(heading).toHaveClass('sticky', 'bg-inherit')
  expect(heading.closest('tr')).toHaveClass('bg-inherit')
  expect(heading.closest('thead')).toHaveClass('bg-secondary')
})

it('uses the stronger destructive text token for a suspended status in the table', () => {
  render(<Fixture />)

  const cell = screen.getByRole('cell', { name: 'Suspended' })
  const status = within(cell).getByText('Suspended')
  expect(status.closest('[data-slot=status-badge]')).toHaveClass(
    'text-destructive-emphasis'
  )
})

it('preserves custom toolbars outside the desktop table surface', () => {
  render(<Fixture toolbar={<button type='button'>Custom filters</button>} />)

  expect(
    screen.getByRole('table').closest('[data-slot=data-table-surface]')
  ).toBeNull()
  expect(screen.getByRole('button', { name: 'Custom filters' })).toBeVisible()
})

it('keeps an expanded filter mounted when switching between desktop card and table views', async () => {
  const user = userEvent.setup()
  render(<Fixture cardView />)

  await user.click(screen.getByRole('button', { name: 'Expand' }))
  await user.type(
    screen.getByRole('textbox', { name: 'Filter by region' }),
    'eu'
  )
  await user.click(screen.getByRole('button', { name: 'Card view' }))

  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Collapse' })).toHaveAttribute(
    'aria-expanded',
    'true'
  )
  expect(screen.getByRole('textbox', { name: 'Filter by region' })).toHaveValue(
    'eu'
  )

  await user.click(screen.getByRole('button', { name: 'Table view' }))

  expect(screen.getByRole('table')).toBeVisible()
  expect(screen.getByRole('textbox', { name: 'Filter by region' })).toHaveValue(
    'eu'
  )
})

it('keeps mobile selection and its row indicator in sync', async () => {
  const matchMedia = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    ...matchMedia(query),
    matches: query === '(max-width: 640px)',
  }))
  const user = userEvent.setup()
  render(<Fixture integrated />)

  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  const checkbox = screen.getByRole('checkbox', { name: 'Select row 2' })
  const filters = screen.getByRole('textbox', { name: 'Filter channels' })
  const surface = filters.closest('[data-slot=data-table-surface]')
  expect(surface).toContainElement(checkbox)
  expect(surface).toContainElement(
    screen.getByRole('navigation', { name: 'Page' })
  )

  await user.click(checkbox)

  expect(checkbox).toBeChecked()
  expect(checkbox.closest('[data-state=selected]')).toHaveTextContent(
    'Suspended'
  )
  expect(surface).toContainElement(
    screen.getByRole('toolbar', { name: 'Bulk actions for 1 selected records' })
  )
  await user.click(screen.getByRole('button', { name: 'Clear selection' }))
  expect(checkbox).not.toBeChecked()
  expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
})

it('lets long field labels wrap next to values in the mobile list', () => {
  const matchMedia = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    ...matchMedia(query),
    matches: query === '(max-width: 640px)',
  }))
  const heading = 'Production gateway deployment region'
  render(<Fixture heading={heading} />)

  for (const label of screen.getAllByText(heading)) {
    expect(label).toBeVisible()
    expect(label).toHaveClass('max-w-1/2', 'wrap-anywhere')
  }
  expect(screen.getByText('Primary')).toBeVisible()
})
