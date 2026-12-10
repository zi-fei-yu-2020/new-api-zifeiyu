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
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance, type i18n as I18n } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { expect, it } from 'vitest'

import { DataTablePagination } from '../pagination'

const rows = [{ id: 1 }, { id: 2 }, { id: 3 }]
const emptyRows: { id: number }[] = []
const i18n = createInstance()
await i18n.init({
  lng: 'en',
  resources: { en: { translation: {} } },
  nsSeparator: false,
  initAsync: false,
})

function Fixture(props: {
  empty?: boolean
  compact?: boolean
  showVisibleRows?: boolean
  rowCount?: number
  i18n?: I18n
}) {
  const table = useReactTable({
    data: props.empty ? emptyRows : rows,
    columns: [{ accessorKey: 'id' }],
    rowCount: props.rowCount,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize: 2 } },
  })
  return (
    <I18nextProvider i18n={props.i18n ?? i18n}>
      <DataTablePagination
        table={table}
        compact={props.compact}
        showVisibleRows={props.showVisibleRows}
      />
    </I18nextProvider>
  )
}
it('moves between pages in compact mode and disables the boundary actions', async () => {
  const user = userEvent.setup()
  render(<Fixture compact />)
  expect(screen.getByText('1 / 2')).toBeVisible()
  expect(
    screen.getByRole('button', { name: 'Go to previous page' })
  ).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Go to next page' }))
  expect(screen.getByText('2 / 2')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Go to next page' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Go to previous page' }))
  expect(screen.getByText('1 / 2')).toBeVisible()
})
it('shows a valid empty page with navigation disabled', () => {
  render(<Fixture empty compact />)
  expect(screen.getByText('1 / 1')).toBeVisible()
  expect(
    screen.getByRole('button', { name: 'Go to previous page' })
  ).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Go to next page' })).toBeDisabled()
})
it('keeps page size selection available in the default layout', () => {
  render(<Fixture />)
  expect(screen.getByRole('combobox', { name: 'Rows per page' })).toBeVisible()
})

it('reports the visible and total rows separately when navigating to a partial page', async () => {
  const user = userEvent.setup()
  render(<Fixture showVisibleRows />)
  const navigation = screen.getByRole('navigation', { name: 'Page' })

  expect(navigation).toHaveTextContent('Visible 2')
  expect(navigation).toHaveTextContent('Total: 3')
  expect(screen.getByRole('button', { name: 'Go to page 1' })).toHaveAttribute(
    'aria-current',
    'page'
  )
  await user.click(screen.getByRole('button', { name: 'Go to page 2' }))

  expect(navigation).toHaveTextContent('Visible 1')
  expect(navigation).toHaveTextContent('Total: 3')
  expect(screen.getByRole('button', { name: 'Go to page 2' })).toHaveAttribute(
    'aria-current',
    'page'
  )
})

it('formats the total in the active interface language and falls back for an invalid language', async () => {
  const locales = [
    ['en', '12,345'],
    ['zhCN', '12,345'],
    ['zhTW', '12,345'],
    ['fr', '12\u202f345'],
    ['ja', '12,345'],
    ['ru', '12\u00a0345'],
    ['vi', '12.345'],
  ] as const
  const localized = createInstance()
  await localized.init({
    lng: 'en',
    fallbackLng: false,
    nsSeparator: false,
    resources: Object.fromEntries(
      locales.map(([language]) => [language, { translation: { Page: 'Page' } }])
    ),
  })
  render(<Fixture i18n={localized} rowCount={12_345} />)

  for (const [language, expected] of [
    ...locales,
    ['not a language', new Intl.NumberFormat().format(12_345)],
  ] as const) {
    await act(async () => {
      await localized.changeLanguage(language)
    })
    expect(screen.getByText('Total:').textContent).toBe(`Total: ${expected}`)
  }
})
