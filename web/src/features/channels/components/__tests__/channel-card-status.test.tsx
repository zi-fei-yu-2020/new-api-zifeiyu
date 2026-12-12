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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, onTestFinished, test } from 'vitest'

import { textColorMap } from '@/components/status-badge'

import { channelSchema } from '../../types'
import { ChannelCard } from '../channel-card'
import { useChannelsColumns } from '../channels-columns'
import { ChannelsProvider, useChannels } from '../channels-provider'

function StatusCard({
  status,
  responseTime = 0,
}: {
  status: number
  responseTime?: number
}) {
  const { sensitiveVisible, setSensitiveVisible } = useChannels()
  const columns = useChannelsColumns({ enableSelection: false }).filter(
    (column) =>
      'accessorKey' in column &&
      (column.accessorKey === 'status' ||
        column.accessorKey === 'response_time')
  )
  const table = useReactTable({
    data: [
      channelSchema.parse({
        id: 1,
        type: 1,
        name: 'Preview channel',
        key: '',
        group: 'standard',
        status,
        created_time: 1,
        test_time: 0,
        response_time: responseTime,
        balance_updated_time: 0,
      }),
    ],
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <>
      <button
        type='button'
        onClick={() => setSensitiveVisible(!sensitiveVisible)}
      >
        {sensitiveVisible ? 'Hide' : 'Show'}
      </button>
      <ChannelCard row={table.getRowModel().rows[0]} isSelected={false} />
    </>
  )
}

test.each([
  [1, 'Enabled', 'border-s-success'],
  [2, 'Disabled', 'border-border'],
  [3, 'Auto Disabled', 'border-s-warning'],
] as const)(
  'pairs current status %s with its diagnostic accent',
  (status, label, accent) => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const view = render(
      <QueryClientProvider client={client}>
        <ChannelsProvider>
          <StatusCard status={status} />
        </ChannelsProvider>
      </QueryClientProvider>
    )

    expect(screen.getByText(label, { exact: true })).toBeVisible()
    const diagnostics = screen.getByRole('group', { name: 'Response' })
    expect(diagnostics).toHaveClass(accent)
    if (status !== 1) expect(diagnostics).not.toHaveClass('border-s-success')
    if (status !== 3) expect(diagnostics).not.toHaveClass('border-s-warning')

    view.unmount()
    client.clear()
  }
)

test.each([
  [1, 'text-success-emphasis'],
  [2, 'text-muted-foreground'],
  [3, 'text-muted-foreground'],
] as const)(
  'shows a previous response time with the appropriate emphasis for status %s',
  (status, color) => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    onTestFinished(() => client.clear())
    render(
      <QueryClientProvider client={client}>
        <ChannelsProvider>
          <StatusCard status={status} responseTime={4200} />
        </ChannelsProvider>
      </QueryClientProvider>
    )

    expect(
      screen.getByText('4.20s').closest('[data-slot=status-badge]')
    ).toHaveClass(color)
  }
)

test('masks the group label and its accent when sensitive values are hidden', async () => {
  const user = userEvent.setup()
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  onTestFinished(() => client.clear())
  render(
    <QueryClientProvider client={client}>
      <ChannelsProvider>
        <StatusCard status={1} />
      </ChannelsProvider>
    </QueryClientProvider>
  )

  const group = screen.getByText('standard')
  expect(group.parentElement).not.toHaveClass(textColorMap.neutral)
  await user.click(screen.getByRole('button', { name: 'Hide' }))
  expect(screen.queryByText('standard')).not.toBeInTheDocument()
  expect(screen.getByText('••••', { exact: true }).parentElement).toHaveClass(
    textColorMap.neutral
  )
})
