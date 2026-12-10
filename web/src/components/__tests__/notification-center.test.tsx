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
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { compile } from 'tailwindcss'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  onTestFinished,
  vi,
} from 'vitest'

import { Button } from '@/components/ui/button'
import { AnnouncementsPanel } from '@/features/dashboard/components/overview/announcements-panel'
import { api } from '@/lib/api'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useNotificationStore } from '@/stores/notification-store'

import { NotificationCenter } from '../notification-center'

const notice = 'Service maintenance is scheduled for Friday.'
const longLink = `https://example.test/${'schedule/'.repeat(35)}`
const announcement = {
  title: 'Maintenance schedule',
  publishDate: '2026-12-09T11:00:00.000Z',
  content: `Details for Friday.\n\n[${longLink}](${longLink})`,
  extra: '**Support stays available.**',
}
const anotherAnnouncement = { id: 12, content: 'Usage reports are ready.' }
const getAnimationsDescriptor = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  'getAnimations'
)
let client: QueryClient

function renderReader(children: ReactNode) {
  return render(
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

async function expectVisibleHeadingFocus(heading: HTMLElement) {
  const utilities = await compile('@tailwind utilities;')
  const style = document.createElement('style')
  style.textContent = utilities.build([...heading.classList])
  document.head.append(style)
  onTestFinished(() => style.remove())
  expect(heading).toHaveFocus()
  expect(heading).toHaveStyle({ outlineStyle: 'solid', outlineWidth: '2px' })
}

// The overview scroll area uses the Web Animations API, which jsdom lacks.
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
    configurable: true,
    value: () => [],
  })
})

afterAll(() => {
  if (getAnimationsDescriptor) {
    Object.defineProperty(
      HTMLElement.prototype,
      'getAnimations',
      getAnimationsDescriptor
    )
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations')
  }
})

beforeEach(() => {
  useNotificationStore.setState(useNotificationStore.getInitialState(), true)
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(STATUS_QUERY_KEY, {
    announcements_enabled: true,
    announcements: [announcement, anotherAnnouncement],
  })
  client.setQueryData(['notice'], { success: true, data: notice })
})

afterEach(() => {
  cleanup()
  client.clear()
  useNotificationStore.persist.clearStorage()
})

it('opens a modal from the public bell, focuses its title and restores focus after Escape', async () => {
  const user = userEvent.setup()
  renderReader(
    <>
      <Button type='button'>Page action</Button>
      <NotificationCenter />
    </>
  )
  const bell = screen.getByRole('button', { name: 'Notifications' })
  expect(bell).toHaveAccessibleDescription('Unread: 3')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  bell.focus()
  await user.keyboard('{Enter}')
  const dialog = screen.getByRole('dialog', { name: 'Announcement center' })
  const heading = within(dialog).getByRole('heading', {
    name: 'Announcement center',
  })
  await waitFor(() => expect(heading).toHaveFocus())
  await expectVisibleHeadingFocus(heading)
  expect(
    within(dialog).getByRole('tab', { name: 'Site notice', selected: true })
  ).toBeVisible()
  expect(within(dialog).getByText(notice)).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Page action' })
  ).not.toBeInTheDocument()

  await user.keyboard('{Escape}')
  await waitFor(() => expect(bell).toHaveFocus())
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('reads only the opened announcement in the same dialog and returns focus to its list row', async () => {
  const user = userEvent.setup()
  renderReader(<NotificationCenter />)
  const bell = screen.getByRole('button', { name: 'Notifications' })
  await user.click(bell)
  const dialog = screen.getByRole('dialog', { name: 'Announcement center' })
  const noticeTab = within(dialog).getByRole('tab', { name: 'Site notice' })
  const updatesTab = within(dialog).getByRole('tab', {
    name: 'Platform updates',
  })
  noticeTab.focus()
  await user.keyboard('{ArrowRight}{Enter}')
  expect(updatesTab).toHaveFocus()
  expect(updatesTab).toHaveAttribute('aria-selected', 'true')
  const listRow = within(dialog).getByRole('button', {
    name: /^Maintenance schedule/,
  })
  const otherRow = within(dialog).getByRole('button', {
    name: /^Usage reports are ready/,
  })
  expect(within(listRow).getByText('Unread')).toBeVisible()
  expect(within(otherRow).getByText('Unread')).toBeVisible()
  expect(listRow.querySelector('time')).toHaveAttribute('title')
  expect(listRow.querySelector('time')).toHaveAttribute(
    'datetime',
    announcement.publishDate
  )
  expect(
    within(dialog).queryByRole('link', { name: longLink })
  ).not.toBeInTheDocument()

  listRow.focus()
  await user.keyboard('{Enter}')
  expect(screen.getAllByRole('dialog')).toEqual([dialog])
  const detailTitle = within(dialog).getByRole('heading', {
    name: announcement.title,
  })
  await expectVisibleHeadingFocus(detailTitle)
  const article = within(dialog).getByRole('article', {
    name: 'Announcement Details',
  })
  expect(
    within(article).queryByRole('heading', { name: 'Content' })
  ).not.toBeInTheDocument()
  expect(within(article).getByRole('link', { name: longLink })).toHaveAttribute(
    'href',
    longLink
  )
  expect(within(article).getByText('Support stays available.')).toBeVisible()
  expect(dialog).toHaveClass(
    'overflow-hidden',
    'max-h-[var(--dialog-available-height,calc(100dvh-2rem))]'
  )
  expect(article.closest('[class~="overflow-y-auto"]')).toHaveClass(
    'min-h-0',
    'overscroll-contain'
  )

  await user.click(within(dialog).getByRole('button', { name: 'Back' }))
  expect(listRow).toHaveFocus()
  expect(within(listRow).queryByText('Unread')).not.toBeInTheDocument()
  expect(within(otherRow).getByText('Unread')).toBeVisible()

  await user.keyboard('{Enter}')
  await user.click(within(dialog).getByRole('button', { name: 'Close' }))
  await waitFor(() => expect(bell).toHaveFocus())
  await user.click(bell)
  const reopened = screen.getByRole('dialog')
  expect(within(reopened).queryByRole('article')).not.toBeInTheDocument()
  expect(
    within(reopened).getByRole('tab', {
      name: 'Platform updates',
      selected: true,
    })
  ).toBeVisible()
})

it('shows the automatic site notice in the same center and mutes it for today', async () => {
  const user = userEvent.setup()
  renderReader(<NotificationCenter autoOpenNotice />)

  const dialog = await screen.findByRole('dialog', {
    name: 'Announcement center',
  })
  expect(
    within(dialog).getByRole('tab', { name: 'Site notice', selected: true })
  ).toBeVisible()
  await user.click(
    within(dialog).getByRole('button', { name: 'Mute for today' })
  )

  const bell = screen.getByRole('button', { name: 'Notifications' })
  await waitFor(() => expect(bell).toHaveFocus())
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(useNotificationStore.getState().isNoticeClosed()).toBe(true)
})

it('shows an empty site notice without a fixed body height and keeps its Close button outside the scroller', async () => {
  const user = userEvent.setup()
  client.setQueryData(['notice'], { success: true, data: '' })
  client.setQueryData(STATUS_QUERY_KEY, { announcements_enabled: false })
  renderReader(<NotificationCenter />)
  await user.click(screen.getByRole('button', { name: 'Notifications' }))

  const dialog = screen.getByRole('dialog', { name: 'Announcement center' })
  expect(dialog.style.getPropertyValue('--dialog-content-height')).toBe('auto')
  const message = within(dialog).getByText('No announcements at this time')
  const scroller = message.closest('[class~="overflow-y-auto"]')
  expect(scroller).toHaveClass('min-h-0', 'overscroll-contain')
  const close = within(dialog).getByRole('button', { name: 'Close' })
  expect(scroller?.contains(close)).toBe(false)
  await user.click(close)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('shares the overview detail and read state with the bell without querying Notice from the overview panel', async () => {
  const user = userEvent.setup()
  client.removeQueries({ queryKey: ['notice'] })
  const request = vi.spyOn(api, 'get')
  const overview = renderReader(<AnnouncementsPanel />)
  const row = screen.getByRole('button', { name: /^Maintenance schedule/ })
  expect(within(row).getByText('Unread')).toBeVisible()

  await user.click(row)
  const dialog = screen.getByRole('dialog', { name: 'Announcement Details' })
  expect(within(dialog).getByRole('link', { name: longLink })).toBeVisible()
  expect(within(dialog).getByText('Support stays available.')).toBeVisible()
  await user.keyboard('{Escape}')
  await waitFor(() => expect(row).toHaveFocus())
  expect(within(row).queryByText('Unread')).not.toBeInTheDocument()
  expect(request).not.toHaveBeenCalled()

  overview.unmount()
  client.setQueryData(['notice'], { success: true, data: '' })
  renderReader(<NotificationCenter />)
  await user.click(screen.getByRole('button', { name: 'Notifications' }))
  const center = screen.getByRole('dialog', { name: 'Announcement center' })
  const sameRow = within(center).getByRole('button', {
    name: /^Maintenance schedule/,
  })
  expect(within(sameRow).queryByText('Unread')).not.toBeInTheDocument()
  expect(within(center).getByText('Unread')).toBeVisible()
})
