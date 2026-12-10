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
import { getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { DataTablePage } from '@/components/data-table'

import { REDEMPTION_STATUS } from '../../constants'
import type { Redemption } from '../../types'
import { RedemptionTicket } from '../redemption-ticket'
import { useRedemptionsColumns } from '../redemptions-columns'
import { RedemptionsProvider } from '../redemptions-provider'

const name = 'LaunchCampaignWithASingleLongNameAndNoSpaces'
const code = 'redemption-test-fixture-0001'
const redemptions: Redemption[] = [
  {
    id: 1,
    user_id: 1,
    name,
    key: code,
    status: REDEMPTION_STATUS.ENABLED,
    quota: 0,
    created_time: Date.UTC(2026, 2, 20, 12) / 1000,
    redeemed_time: 0,
    expired_time: 0,
    used_user_id: 0,
  },
]

function MobileRedemptions(props: { records?: Redemption[] }) {
  const columns = useRedemptionsColumns()
  const table = useReactTable({
    data: props.records ?? redemptions,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })
  return (
    <DataTablePage
      table={table}
      columns={columns}
      enableCardView
      renderCard={(row) => <RedemptionTicket row={row} />}
    />
  )
}

it('wraps a long mobile name and keeps the existing masked-code and row actions', async () => {
  const matchMedia = window.matchMedia
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    ...matchMedia(query),
    matches: query === '(max-width: 640px)' || matchMedia(query).matches,
  }))
  const user = userEvent.setup()
  render(
    <RedemptionsProvider>
      <MobileRedemptions />
    </RedemptionsProvider>
  )

  const ticket = screen.getByRole('article')
  const title = within(ticket).getByRole('heading', { name })
  expect(within(title).getByText(name)).toHaveClass(
    'wrap-anywhere',
    'whitespace-normal'
  )
  expect(title.closest('header')).toContainElement(
    within(ticket).getByText('Unused')
  )
  const created = within(ticket).getByText(/^2026-03-\d{2} \d{2}:\d{2}:\d{2}$/)
  expect(created).toBeVisible()
  expect(created).toHaveClass('wrap-anywhere', 'whitespace-normal')
  expect(within(ticket).getByText('Never')).toBeVisible()
  await user.click(within(ticket).getByRole('checkbox', { name: 'Select row' }))
  expect(
    within(ticket).getByRole('checkbox', { name: 'Select row' })
  ).toBeChecked()
  expect(screen.queryByText(code)).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /redempti.*ure-0001/ }))
  expect(
    within(await screen.findByRole('dialog')).getByText(code)
  ).toBeVisible()
  await user.keyboard('{Escape}')

  await user.click(screen.getByRole('button', { name: 'Open menu' }))
  expect(await screen.findByRole('menuitem', { name: 'Disable' })).toBeVisible()
})

it('distinguishes redeemed and expired codes from unused and disabled codes', () => {
  const cases = [
    {
      label: 'Unused',
      status: REDEMPTION_STATUS.ENABLED,
      tone: 'bg-muted-foreground',
    },
    {
      label: 'Disabled',
      status: REDEMPTION_STATUS.DISABLED,
      tone: 'bg-muted-foreground',
    },
    { label: 'Used', status: REDEMPTION_STATUS.USED, tone: 'bg-success' },
    {
      label: 'Expired',
      status: REDEMPTION_STATUS.ENABLED,
      tone: 'bg-warning',
    },
  ]
  const records = cases.map(({ label, status }, index) => ({
    ...redemptions[0],
    id: index + 1,
    name: `Campaign ${index + 1}`,
    status,
    expired_time: label === 'Expired' ? Date.UTC(2020, 0, 1) / 1000 : 0,
    used_user_id: label === 'Used' ? 2 : 0,
  }))
  render(
    <RedemptionsProvider>
      <MobileRedemptions records={records} />
    </RedemptionsProvider>
  )

  for (const { label, tone } of cases) {
    const status = screen.getByText(label)
    expect(status).toBeVisible()
    expect(
      status
        .closest('[data-slot="status-badge"]')
        ?.querySelector('[aria-hidden="true"]')
    ).toHaveClass(tone)
  }
})
