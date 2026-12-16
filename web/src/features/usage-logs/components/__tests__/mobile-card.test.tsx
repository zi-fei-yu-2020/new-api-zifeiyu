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
import {
  getCoreRowModel,
  useReactTable,
  type VisibilityState,
} from '@tanstack/react-table'
import {
  render,
  renderHook,
  screen,
  within,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { DataTableView } from '@/components/data-table'

import { usageLogSchema, type UsageLog } from '../../data/schema'
import { useColumnsByCategory } from '../../lib/columns'
import { useCommonLogsColumns } from '../columns/common-logs-columns'
import { UsageLogsMobileList } from '../usage-logs-mobile-card'
import { UsageLogsProvider, useUsageLogsContext } from '../usage-logs-provider'

const longName = 'enterprise-production-failover-2026-without-any-short-alias'
const log = usageLogSchema.parse({
  id: 1,
  user_id: 2,
  created_at: 1788840000,
  type: 2,
  content: '',
  model_name: longName,
  username: 'production-admin',
  channel: 372,
  channel_name: longName,
  token_name: 'backend-production-token',
  group: 'enterprise-production',
  quota: 123456789,
  use_time: 1.5,
  prompt_tokens: 1200,
  completion_tokens: 800,
  other: JSON.stringify({
    cache_tokens: 300,
    cache_creation_tokens_5m: 200,
    model_ratio: 1,
  }),
})

function Fixture(props: {
  admin?: boolean
  desktop?: boolean
  visibility?: VisibilityState
  logs?: UsageLog[]
  loading?: boolean
}) {
  const columns = useCommonLogsColumns(props.admin ?? true, false)
  const context = useUsageLogsContext()
  const table = useReactTable({
    data: props.logs ?? [log],
    columns,
    getCoreRowModel: getCoreRowModel(),
    state: { columnVisibility: props.visibility ?? {} },
  })
  return (
    <>
      <button type='button' onClick={() => context.setSensitiveVisible(false)}>
        Hide sensitive data
      </button>
      {props.desktop ? (
        <DataTableView table={table} />
      ) : (
        <UsageLogsMobileList
          table={table}
          logCategory='common'
          isLoading={props.loading}
        />
      )}
    </>
  )
}

function renderLogs(props: Parameters<typeof Fixture>[0] = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(['status'], {})
  queryClient.setQueryData(['pricing'], { data: [], vendors: [] })

  return render(
    <QueryClientProvider client={queryClient}>
      <UsageLogsProvider>
        <Fixture {...props} />
      </UsageLogsProvider>
    </QueryClientProvider>
  )
}

it('shows model mismatch evidence when tapping the mobile model badge', async () => {
  const user = userEvent.setup()
  renderLogs({
    logs: [
      {
        ...log,
        other: JSON.stringify({
          response_model: {
            requested_model: longName,
            upstream_model: 'mapped-model',
            returned_model: 'unexpected-model',
          },
        }),
      },
    ],
  })
  await user.click(
    screen.getByRole('button', {
      name: `Model: ${longName}, Response model: unexpected-model`,
    })
  )
  const dialog = await screen.findByRole('dialog', { name: 'Model' })
  expect(
    within(dialog).getByText('Response model: unexpected-model')
  ).toBeVisible()
  expect(within(dialog).getByText('mapped-model')).toBeVisible()
  expect(within(dialog).getByText('unexpected-model')).toBeVisible()
})

it('opens long channel text on tap and copies the complete value', async () => {
  const user = userEvent.setup()
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  renderLogs()
  await user.click(
    screen.getByRole('button', { name: `Channel: ${longName} #372` })
  )
  const dialog = await screen.findByRole('dialog', { name: 'Channel' })
  expect(within(dialog).getByText(`${longName} #372`)).toHaveClass(
    '[overflow-wrap:anywhere]'
  )
  await user.click(
    within(dialog).getByRole('button', { name: 'Copy to clipboard' })
  )
  expect(copy).toHaveBeenCalledWith(`${longName} #372`)
  await user.keyboard('{Escape}')
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  )
  expect(
    screen.getByRole('button', { name: `Channel: ${longName} #372` })
  ).toHaveFocus()
})

it('opens the matching request from its summary and returns keyboard focus on close', async () => {
  const user = userEvent.setup()
  renderLogs({ logs: [{ ...log, request_id: 'request-2026-inspect' }] })

  const record = screen.getByRole('article')
  const preview = within(record).getByTitle('Click to view full details')
  preview.focus()
  await user.keyboard('{Enter}')

  const dialog = await screen.findByRole('dialog', { name: /Log Details/ })
  expect(within(dialog).getByText('request-2026-inspect')).toBeVisible()
  await user.keyboard('{Escape}')
  await waitFor(() => expect(preview).toHaveFocus())
})

it.each([false, true])(
  'copies the full mobile model name with the keyboard without opening details when there is no mapping or difference (response observed: %s)',
  async (observed) => {
    const user = userEvent.setup()
    const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    renderLogs({
      logs: [
        {
          ...log,
          other: observed
            ? JSON.stringify({
                response_model: {
                  requested_model: longName,
                  upstream_model: longName,
                  returned_model: longName,
                },
              })
            : log.other,
        },
      ],
    })
    const button = screen.getByRole('button', { name: `Model: ${longName}` })
    const modelText = within(button).getByText(longName)
    expect(modelText).toHaveClass(
      'line-clamp-2',
      'leading-5',
      '[overflow-wrap:anywhere]'
    )
    expect(modelText.closest('[data-slot="status-badge"]')).toHaveClass(
      'max-w-full',
      'min-h-6',
      'py-px'
    )
    button.focus()
    await user.keyboard('{Enter}')
    expect(copy).toHaveBeenCalledWith(longName)
    expect(
      screen.queryByRole('dialog', { name: 'Model' })
    ).not.toBeInTheDocument()
  }
)

it('hides sensitive names and disables full-text inspection when privacy is enabled', async () => {
  const user = userEvent.setup()
  renderLogs()
  await user.click(screen.getByRole('button', { name: 'Hide sensitive data' }))
  expect(screen.queryByText('production-admin')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: /Channel:/ })
  ).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: /Token:/ })
  ).not.toBeInTheDocument()
})

it('respects hidden columns and omits admin fields in the self view', () => {
  renderLogs({
    admin: false,
    visibility: { token_name: false, model_name: false },
  })
  expect(
    screen.queryByRole('button', {
      name: /Channel:|User:|Token:|Group:|Model:/,
    })
  ).not.toBeInTheDocument()
  expect(screen.queryByText('enterprise-production')).not.toBeInTheDocument()
})

it.each([false, true])(
  'keeps input, output, and both cache quantities together (desktop=%s)',
  (desktop) => {
    renderLogs({ desktop })

    if (desktop) {
      const tokens = screen.getByRole('cell', { name: /1,200 \/ 800/ })
      expect(tokens).toHaveTextContent('Cache↓ 300')
      expect(tokens).toHaveTextContent('↑ 200')
    } else {
      const input = screen.getByText('Input').parentElement
      expect(input).toHaveTextContent('Input 1,200')
      expect(screen.getByText('Output').parentElement).toHaveTextContent(
        'Output 800'
      )
      expect(input?.parentElement).toHaveTextContent('Cache ↓ 300')
      expect(input?.parentElement).toHaveTextContent('Cache ↑ 200')
    }
  }
)

it('shows the established empty state when no logs exist', () => {
  renderLogs({ logs: [] })
  expect(screen.getByText('No Logs Found')).toBeVisible()
})

it.each([false, true])(
  'keeps timing in the right column for streaming=%s',
  (streaming) => {
    renderLogs({
      logs: [
        {
          ...log,
          is_stream: streaming,
          use_time: 58,
          other: JSON.stringify({ frt: 58000 }),
        },
      ],
    })
    const row = screen
      .getByRole('button', { name: /^Time:/ })
      .closest('[data-slot="log-time-and-timing"]')
    expect(row).toHaveClass('grid', 'grid-cols-2')
    expect(
      screen.getByRole('button', { name: /^Time:/ }).parentElement
    ).toHaveClass('flex-col', 'justify-between')
    const duration = within(row as HTMLElement).getByText('Duration')
    expect(duration.closest('.col-start-2')).not.toBeNull()
    expect(duration.parentElement).toHaveClass('min-w-0', 'flex-wrap')
    if (streaming) {
      expect(within(row as HTMLElement).getByText('Stream')).toHaveClass(
        'bg-info/10'
      )
      expect(within(row as HTMLElement).getByText('First token')).toBeVisible()
    } else {
      expect(
        within(row as HTMLElement).getByText('Non-stream')
      ).not.toHaveClass('bg-info/10')
      expect(within(row as HTMLElement).queryByText('First token')).toBeNull()
    }
  }
)

it('orders the desktop log columns for reading a request', () => {
  const { result } = renderHook(() =>
    useColumnsByCategory('common', true, false)
  )
  const ids = result.current.map(
    (column) =>
      column.id ?? ('accessorKey' in column ? column.accessorKey : undefined)
  )

  expect(ids).toEqual([
    'created_at',
    'channel',
    'user',
    'token_name',
    'model_name',
    'is_stream',
    'prompt_tokens',
    'quota',
    'use_time',
    'content',
  ])
})

it('retains the user avatar and model badge in the mobile summary', () => {
  renderLogs()
  expect(screen.getByText('P')).toBeVisible()
  const modelButton = screen.getByRole('button', { name: `Model: ${longName}` })
  expect(modelButton.querySelector('[data-slot="status-badge"]')).not.toBeNull()
})

it.each([false, true])(
  'uses the same severity for a timing value and its rail (desktop=%s)',
  (desktop) => {
    renderLogs({
      desktop,
      logs: [
        { ...log, is_stream: true, use_time: 10, completion_tokens: 300 },
        {
          ...log,
          id: 2,
          is_stream: true,
          use_time: 10,
          completion_tokens: 10,
          other: JSON.stringify({ frt: 5000 }),
        },
        {
          ...log,
          id: 3,
          is_stream: true,
          use_time: 30,
          completion_tokens: 10,
          other: JSON.stringify({ frt: 10000 }),
        },
      ],
    })

    const [normal, slow, verySlow] = screen
      .getAllByRole(desktop ? 'row' : 'article')
      .slice(desktop ? 1 : 0)
      .map((record) => within(record))

    expect(normal.getByText('First token').parentElement).toHaveClass(
      'border-s-transparent'
    )
    expect(normal.getByText('N/A').parentElement).toHaveClass(
      'text-muted-foreground'
    )
    expect(normal.getByText('Duration').parentElement).toHaveClass(
      'border-s-success'
    )
    expect(normal.getByText('10.0s').parentElement).toHaveClass(
      'text-success-emphasis'
    )
    expect(normal.queryByRole('img', { name: /Warning/ })).toBeNull()

    for (const label of ['First token', 'Duration']) {
      const warning = slow.getByText(label).parentElement
      expect(warning).toHaveClass('border-s-3', 'border-s-warning')
      expect(warning?.querySelector('svg')).toBeNull()

      const danger = verySlow.getByText(label).parentElement
      expect(danger).toHaveClass('border-s-3', 'border-s-destructive')
      expect(danger?.querySelector('svg')).toBeNull()
    }
    expect(slow.getByText('5.0s').parentElement).toHaveClass(
      'text-warning-emphasis'
    )
    expect(verySlow.getByText('30.0s').parentElement).toHaveClass(
      'text-destructive-emphasis'
    )
  }
)

it('uses the same identity colors in the table and mobile cards', () => {
  const logs = [
    log,
    {
      ...log,
      id: 2,
      channel: 19,
      username: 'relay-operator',
      group: 'default',
    },
  ]
  const table = within(renderLogs({ desktop: true, logs }).container)
  const mobile = within(renderLogs({ logs }).container)
  const identityLabels = [
    ['#372', '#19'],
    ['production-admin', 'relay-operator'],
    ['enterprise-production', 'default'],
  ]

  for (const [first, second] of identityLabels) {
    const tableDots = [first, second].map((label) =>
      table
        .getByText(label)
        .closest('[data-slot="status-badge"]')
        ?.querySelector('span[aria-hidden="true"]')
    )
    const mobileDots = [first, second].map((label) =>
      mobile
        .getByText(label)
        .closest('[data-slot="status-badge"]')
        ?.querySelector('span[aria-hidden="true"]')
    )
    expect(tableDots[0]).toBeVisible()
    expect(tableDots[1]).toBeVisible()
    expect(tableDots[0]?.className).not.toBe(tableDots[1]?.className)
    expect(mobileDots.map((dot) => dot?.className)).toEqual(
      tableDots.map((dot) => dot?.className)
    )
  }
})

it('distinguishes channel IDs with the same digits and keeps repeated IDs the same color', () => {
  renderLogs({
    desktop: true,
    logs: [
      { ...log, channel: 12 },
      { ...log, id: 2, channel: 21 },
      { ...log, id: 3, channel: 12 },
    ],
  })

  const [first, repeated] = screen
    .getAllByText('#12')
    .map((label) => label.closest('[data-slot="status-badge"]'))
  const other = screen.getByText('#21').closest('[data-slot="status-badge"]')

  expect(first).toHaveClass('font-semibold')
  expect(first).not.toHaveClass('text-foreground')
  const firstDot = first?.querySelector('[aria-hidden="true"]')
  const repeatedDot = repeated?.querySelector('[aria-hidden="true"]')
  const otherDot = other?.querySelector('[aria-hidden="true"]')
  expect(firstDot).toBeVisible()
  expect(otherDot).toBeVisible()
  expect(firstDot?.className).toBe(repeatedDot?.className)
  expect(firstDot?.className).not.toBe(otherDot?.className)
})

it('reveals the original stream error details from a named keyboard target', async () => {
  const user = userEvent.setup()
  renderLogs({
    logs: [
      {
        ...log,
        is_stream: true,
        other: JSON.stringify({
          stream_status: {
            status: 'error',
            end_reason: 'unexpected_eof',
            error_count: 2,
          },
        }),
      },
    ],
  })

  const marker = screen.getByRole('img', { name: 'Stream Status: Error' })
  expect(screen.getByText('Stream')).toHaveAttribute(
    'data-variant',
    'destructive'
  )
  screen.getByRole('button', { name: /^Time:/ }).focus()
  await user.tab()
  expect(marker).toHaveFocus()
  expect(marker).toHaveAccessibleDescription('unexpected_eof. Soft Errors: 2')
  expect(await screen.findByText('unexpected_eof')).toBeVisible()
  expect(screen.getByText('Soft Errors: 2')).toBeVisible()
})

it('omits unused token and throughput placeholders for async jobs', () => {
  renderLogs({
    logs: [
      {
        ...log,
        prompt_tokens: 0,
        completion_tokens: 0,
        other: JSON.stringify({ is_task: true }),
      },
    ],
  })
  expect(screen.getByText('Async')).toBeVisible()
  expect(screen.queryByText('Input')).not.toBeInTheDocument()
  const timing = screen
    .getByRole('button', { name: /^Time:/ })
    .closest('[data-slot="log-time-and-timing"]')
  expect(within(timing as HTMLElement).queryByText('—')).not.toBeInTheDocument()
})

it('labels a task whose result was returned in the response as synchronous', () => {
  renderLogs({
    logs: [
      {
        ...log,
        prompt_tokens: 0,
        completion_tokens: 0,
        other: JSON.stringify({ is_task: true, task_sync: true }),
      },
    ],
  })
  expect(screen.getByText('Sync')).toBeVisible()
  expect(screen.queryByText('Async')).not.toBeInTheDocument()
})

it('shows mapped model names in full when inspecting a mobile model badge', async () => {
  const user = userEvent.setup()
  renderLogs({
    logs: [
      {
        ...log,
        other: JSON.stringify({
          is_model_mapped: true,
          upstream_model_name:
            'provider-production-mapped-model-with-a-long-name',
        }),
      },
    ],
  })
  await user.click(screen.getByRole('button', { name: `Model: ${longName}` }))
  const dialog = await screen.findByRole('dialog', { name: 'Model' })
  expect(within(dialog).getByText('Actual Model')).toBeVisible()
  expect(
    within(dialog).getByText(
      'provider-production-mapped-model-with-a-long-name'
    )
  ).toBeVisible()
})

it('shows loading placeholders without displaying stale log fields', () => {
  renderLogs({ loading: true })
  expect(screen.getByRole('status', { name: 'Loading' })).toHaveAttribute(
    'aria-busy',
    'true'
  )
  expect(
    screen.queryByRole('button', { name: /^Model:/ })
  ).not.toBeInTheDocument()
})

it('labels a no-output upstream failure apart from other errors', () => {
  const errorLog = { ...log, type: 5, quota: 0, content: 'status_code=500' }
  renderLogs({
    logs: [
      { ...errorLog, id: 11 },
      {
        ...errorLog,
        id: 12,
        content: 'status_code=400, Invalid signature',
        other: JSON.stringify({ empty_failure: true }),
      },
    ],
  })
  expect(screen.getAllByText('Error')).toHaveLength(1)
  expect(screen.getAllByText('No-output failure')).toHaveLength(1)
})
