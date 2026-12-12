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
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { expect, it } from 'vitest'

import type { MidjourneyLog, TaskLog } from '../../types'
import { useDrawingLogsColumns } from '../columns/drawing-logs-columns'
import { useTaskLogsColumns } from '../columns/task-logs-columns'
import { UsageLogsMobileList } from '../usage-logs-mobile-card'
import { UsageLogsProvider } from '../usage-logs-provider'

const task: TaskLog = {
  id: 16,
  task_id: 'task-image-edit',
  user_id: 7,
  username: 'operator',
  platform: 'alibaba',
  action: 'GENERATE',
  channel_id: 357,
  group: 'default',
  quota: 25000,
  submit_time: 1788600600,
  start_time: 1788600610,
  finish_time: 1788600620,
  status: 'SUCCESS',
  progress: '100%',
  admin_info: {
    task_plugin: { key: 'alibaba', name: 'Alibaba Bailian', version: '1.4.0' },
  },
  root_info: { upstream_task_id: 'upstream-private' },
}
const drawing: MidjourneyLog = {
  id: 22,
  mj_id: 'drawing-studio',
  user_id: 7,
  channel_id: 357,
  code: 1,
  action: 'IMAGINE',
  submit_time: 1788600600000,
  status: 'SUCCESS',
  progress: '100%',
  prompt:
    'A studio lit by a skylight, with ink drawings of leaves on the wall.',
  prompt_en: 'Draw a studio under a skylight.',
  image_url: 'https://example.com/drawing-studio.webp',
}

function TaskRecordFixture(props: { isAdmin: boolean; logs: TaskLog[] }) {
  const columns = useTaskLogsColumns(props.isAdmin, false)
  const table = useReactTable({
    data: props.logs,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })
  return <UsageLogsMobileList table={table} logCategory='task' />
}

function DrawingRecordFixture(props: {
  log?: MidjourneyLog
  visibility?: VisibilityState
}) {
  const columns = useDrawingLogsColumns(true)
  const table = useReactTable({
    data: [props.log ?? drawing],
    columns,
    state: { columnVisibility: props.visibility ?? {} },
    getCoreRowModel: getCoreRowModel(),
  })
  return <UsageLogsMobileList table={table} logCategory='drawing' />
}

function renderRecord(children: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <UsageLogsProvider>{children}</UsageLogsProvider>
    </QueryClientProvider>
  )
}

it('keeps progress and artifacts with their task and opens its chronological details', async () => {
  const user = userEvent.setup()
  renderRecord(<TaskRecordFixture isAdmin logs={[task]} />)
  const record = within(screen.getByRole('article'))

  expect(record.getByText(task.task_id)).toBeVisible()
  expect(record.getByText('Success')).not.toHaveClass('truncate')
  expect(record.getByText('Alibaba Bailian')).toBeVisible()
  expect(record.getByText('#357')).toBeVisible()
  expect(record.getByText('20.0s').parentElement).toHaveClass(
    'text-success-emphasis'
  )
  expect(record.getByRole('progressbar', { name: 'Progress' })).toHaveAttribute(
    'aria-valuetext',
    '100%'
  )
  expect(record.getByRole('button', { name: /Artifacts/ })).toBeVisible()
  await user.click(record.getByRole('button', { name: 'View details' }))

  const dialog = within(
    await screen.findByRole('dialog', { name: /Task Details/ })
  )
  expect(
    dialog.getAllByRole('listitem').map((item) => item.firstChild?.textContent)
  ).toEqual([
    expect.stringContaining('Submit Time'),
    expect.stringContaining('Start Time'),
    expect.stringContaining('Finish Time'),
  ])
  expect(dialog.queryByText('upstream-private')).not.toBeInTheDocument()
})

it('shows provider progress messages without inventing a percentage or exposing admin fields in self view', async () => {
  const user = userEvent.setup()
  renderRecord(
    <TaskRecordFixture
      isAdmin={false}
      logs={[{ ...task, progress: 'Waiting for worker' }]}
    />
  )

  expect(screen.getByText('Waiting for worker')).toBeVisible()
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  expect(screen.queryByText('Alibaba Bailian')).not.toBeInTheDocument()
  expect(screen.queryByText('#357')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'View details' }))
  const dialog = within(
    await screen.findByRole('dialog', { name: /Task Details/ })
  )
  expect(dialog.queryByText('Admin Only')).not.toBeInTheDocument()
  expect(dialog.queryByText('upstream-private')).not.toBeInTheDocument()
})

it('keeps a long task duration distinguishable from the successful outcome', () => {
  renderRecord(
    <TaskRecordFixture
      isAdmin={false}
      logs={[{ ...task, finish_time: task.submit_time + 301 }]}
    />
  )

  const record = within(screen.getByRole('article'))
  expect(record.getByText('Success')).toBeVisible()
  expect(record.getByText('301.0s').parentElement).toHaveClass(
    'text-destructive-emphasis'
  )
  expect(record.queryByRole('img', { name: /Warning/ })).not.toBeInTheDocument()
})

it('preserves the drawing action and identifies a drawing duration over one minute', () => {
  renderRecord(
    <DrawingRecordFixture
      log={{ ...drawing, finish_time: drawing.submit_time + 61_000 }}
    />
  )

  const record = within(screen.getByRole('article'))
  expect(record.getByText('Draw')).toBeVisible()
  expect(record.getByText('61.0s').parentElement).toHaveClass(
    'text-destructive-emphasis'
  )
  expect(record.queryByRole('img', { name: /Warning/ })).not.toBeInTheDocument()
})

it('opens the full drawing prompt and its image on demand from the same record', async () => {
  const user = userEvent.setup()
  renderRecord(<DrawingRecordFixture />)
  const record = within(screen.getByRole('article'))
  expect(
    screen.queryByRole('img', { name: 'Generated image' })
  ).not.toBeInTheDocument()

  const prompt = record.getByRole('button', { name: drawing.prompt })
  prompt.focus()
  await user.keyboard('{Enter}')
  const promptDialog = within(
    await screen.findByRole('dialog', { name: 'Prompt Details' })
  )
  expect(promptDialog.getByText(drawing.prompt)).toBeVisible()
  expect(
    promptDialog.getByText('Draw a studio under a skylight.')
  ).toBeVisible()
  await user.keyboard('{Escape}')
  await waitFor(() => expect(prompt).toHaveFocus())

  await user.click(record.getByRole('button', { name: 'View' }))
  const imageDialog = within(
    await screen.findByRole('dialog', { name: 'Image Preview' })
  )
  expect(
    imageDialog.getByRole('img', { name: 'Generated image' })
  ).toHaveAttribute('src', drawing.image_url)
})

it('omits hidden drawing fields from the prompt and image record', () => {
  renderRecord(
    <DrawingRecordFixture
      visibility={{ prompt: false, image_url: false, channel_id: false }}
    />
  )

  expect(screen.getByRole('article')).toHaveTextContent(drawing.mj_id)
  expect(screen.queryByText(drawing.prompt)).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'View' })).not.toBeInTheDocument()
  expect(screen.queryByText('#357')).not.toBeInTheDocument()
})
