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
  act,
  cleanup,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode, type ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useNotifications } from '@/hooks/use-notifications'
import { getAnnouncementKey } from '@/lib/announcement'
import * as noticeApi from '@/lib/api'
import { STATUS_QUERY_KEY, STATUS_STORAGE_KEY } from '@/lib/status-query'
import { useNotificationStore } from '@/stores/notification-store'

const notice = 'Site maintenance is scheduled for Friday.'
const announcement = { id: 42, content: 'New models are available.' }
const legacyAnnouncement = {
  publishDate: '2026-12-09',
  content: ' Maintenance ',
  extra: ' Details ',
  type: 'warning',
  title: 'Schedule',
  link: '/maintenance',
}
const noticeQueryKey = ['notice']
let client: QueryClient

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <StrictMode>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </StrictMode>
  )
}

function cacheNotice(content: string) {
  client.setQueryData(noticeQueryKey, { success: true, data: content })
}

function deferNoticeResponse() {
  let respond!: (
    response: Awaited<ReturnType<typeof noticeApi.getNotice>>
  ) => void
  const request = vi.spyOn(noticeApi, 'getNotice').mockReturnValue(
    new Promise((resolve) => {
      respond = resolve
    })
  )
  return { request, respond }
}

beforeEach(() => {
  useNotificationStore.setState(useNotificationStore.getInitialState(), true)
  localStorage.removeItem(STATUS_STORAGE_KEY)
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(STATUS_QUERY_KEY, {
    announcements_enabled: true,
    announcements: [announcement, legacyAnnouncement],
  })
})

afterEach(() => {
  cleanup()
  client.clear()
  useNotificationStore.persist.clearStorage()
})

it('refreshes each consumer when an announcement is read by stored ID or hash', () => {
  cacheNotice('')
  const { result } = renderHook(
    () => [useNotifications(), useNotifications()],
    { wrapper: Wrapper }
  )
  expect(result.current[0].unreadAnnouncementsCount).toBe(2)

  act(() =>
    useNotificationStore.getState().markAnnouncementsRead(['hash:vc85sc'])
  )
  expect(result.current[0].unreadAnnouncementsCount).toBe(1)
  expect(result.current[1].isRead(legacyAnnouncement)).toBe(true)

  act(() => result.current[0].markAnnouncementAsRead(announcement))
  expect(result.current[1].unreadAnnouncementsCount).toBe(0)
  expect(result.current[1].isRead({ ...announcement, id: '42' })).toBe(true)
  expect(useNotificationStore.getState().readAnnouncementKeys).toEqual([
    'hash:vc85sc',
    'id:42',
  ])
})

it('keeps legacy announcement keys and treats malformed text fields as empty', () => {
  expect(getAnnouncementKey(legacyAnnouncement)).toBe('hash:vc85sc')
  expect(getAnnouncementKey({ id: 0, content: 'New text' })).toBe('id:0')
  expect(
    getAnnouncementKey({
      publishDate: 20261209,
      type: 7,
      content: 91,
      extra: false,
      title: { text: 'Invalid title' },
      link: ['/invalid-link'],
    })
  ).toBe('hash:-is4ucn')
})

it('chooses an unread tab on manual open and marks only what is opened', () => {
  cacheNotice(notice)
  const { result } = renderHook(() => useNotifications(), { wrapper: Wrapper })

  expect(result.current.popoverOpen).toBe(false)
  expect(result.current.unreadCount).toBe(3)
  act(() => result.current.openPopover('announcements'))
  expect(result.current.activeTab).toBe('announcements')
  expect(result.current.unreadCount).toBe(3)

  act(() => result.current.setActiveTab('notice'))
  expect(result.current.unreadNoticeCount).toBe(0)
  expect(result.current.unreadAnnouncementsCount).toBe(2)
  act(() => result.current.setActiveTab('announcements'))
  expect(result.current.unreadAnnouncementsCount).toBe(2)

  act(() => result.current.closePopover())
  act(() => result.current.setActiveTab('notice'))
  act(() => result.current.setPopoverOpen(true))
  expect(result.current.activeTab).toBe('announcements')
  expect(result.current.unreadCount).toBe(2)
  act(() => result.current.markAnnouncementAsRead(announcement))
  expect(result.current.unreadAnnouncementsCount).toBe(1)
  expect(result.current.isRead(legacyAnnouncement)).toBe(false)
})

it.each([
  { mode: 'manually', autoOpenNotice: false },
  { mode: 'automatically', autoOpenNotice: true },
])(
  'marks a late Notice opened $mode while the status request is pending',
  async ({ autoOpenNotice }) => {
    const { respond } = deferNoticeResponse()
    client.removeQueries({ queryKey: STATUS_QUERY_KEY })
    vi.spyOn(noticeApi, 'getStatus').mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useNotifications({ autoOpenNotice }), {
      wrapper: Wrapper,
    })
    if (!autoOpenNotice) act(() => result.current.openPopover('notice'))
    expect(result.current.loading).toBe(true)
    expect(useNotificationStore.getState().lastReadNotice).toBe('')

    await act(async () => respond({ success: true, data: notice }))
    await waitFor(() =>
      expect(useNotificationStore.getState().lastReadNotice).toBe(notice)
    )
    expect(result.current.popoverOpen).toBe(true)
    expect(result.current.activeTab).toBe('notice')
    expect(result.current.notice).toBe(notice)
    expect(result.current.unreadNoticeCount).toBe(0)
  }
)

it('opens a late Notice once across repeated mounts and remembers it after hydration', async () => {
  const { request, respond } = deferNoticeResponse()
  const { result, rerender, unmount } = renderHook(
    ({ autoOpenNotice }) => [
      useNotifications({ autoOpenNotice }),
      useNotifications({ autoOpenNotice }),
    ],
    { initialProps: { autoOpenNotice: true }, wrapper: Wrapper }
  )
  expect(result.current.map((view) => view.popoverOpen)).toEqual([false, false])
  await act(async () => respond({ success: true, data: ` ${notice} ` }))

  await waitFor(() =>
    expect(result.current.map((view) => view.popoverOpen)).toEqual([
      true,
      false,
    ])
  )
  expect(result.current[0].activeTab).toBe('notice')
  expect(result.current[0].unreadNoticeCount).toBe(0)
  expect(result.current[1].unreadAnnouncementsCount).toBe(2)
  expect(request).toHaveBeenCalledOnce()
  act(() => result.current[0].closePopover())
  rerender({ autoOpenNotice: false })
  rerender({ autoOpenNotice: true })
  expect(result.current.map((view) => view.popoverOpen)).toEqual([false, false])
  unmount()

  // A reload restores read state and fetches Notice without the React Query cache.
  const persisted = localStorage.getItem('notification-storage')
  if (!persisted) throw new Error('Expected persisted read state')
  useNotificationStore.setState(useNotificationStore.getInitialState(), true)
  localStorage.setItem('notification-storage', persisted)
  await useNotificationStore.persist.rehydrate()
  client.removeQueries({ queryKey: noticeQueryKey })
  request.mockResolvedValue({ success: true, data: notice })

  const revisit = renderHook(() => useNotifications({ autoOpenNotice: true }), {
    wrapper: Wrapper,
  })
  await waitFor(() => expect(revisit.result.current.notice).toBe(notice))
  expect(revisit.result.current.popoverOpen).toBe(false)
  expect(revisit.result.current.unreadNoticeCount).toBe(0)
  expect(request).toHaveBeenCalledTimes(2)
})

it('waits for stale Notice revalidation and keeps a newer Notice unread while reading', async () => {
  const updatedNotice = `${notice} Services remain available.`
  const { respond } = deferNoticeResponse()
  client.setQueryData(
    noticeQueryKey,
    { success: true, data: 'Old cached notice' },
    {
      updatedAt: Date.now() - 600_000,
    }
  )
  const { result } = renderHook(
    () => useNotifications({ autoOpenNotice: true }),
    {
      wrapper: Wrapper,
    }
  )
  expect(result.current.popoverOpen).toBe(false)
  expect(useNotificationStore.getState().lastReadNotice).toBe('')

  await act(async () => respond({ success: true, data: notice }))
  await waitFor(() => expect(result.current.popoverOpen).toBe(true))
  expect(result.current.notice).toBe(notice)
  expect(useNotificationStore.getState().lastReadNotice).toBe(notice)
  act(() => cacheNotice(updatedNotice))
  await waitFor(() => expect(result.current.unreadNoticeCount).toBe(1))
  expect(result.current.notice).toBe(notice)
  expect(useNotificationStore.getState().lastReadNotice).toBe(notice)
  act(() => result.current.closePopover())
  await waitFor(() => expect(result.current.notice).toBe(updatedNotice))
  expect(result.current.popoverOpen).toBe(true)
  expect(useNotificationStore.getState().lastReadNotice).toBe(updatedNotice)
})

it('leaves a late Notice unread until an open announcement list is closed', async () => {
  cacheNotice('')
  const { result } = renderHook(
    () => useNotifications({ autoOpenNotice: true }),
    {
      wrapper: Wrapper,
    }
  )
  expect(result.current.popoverOpen).toBe(false)
  act(() => result.current.setPopoverOpen(true))
  expect(result.current.activeTab).toBe('announcements')

  act(() => cacheNotice(notice))
  await waitFor(() => expect(result.current.unreadNoticeCount).toBe(1))
  expect(result.current.activeTab).toBe('announcements')
  expect(result.current.unreadAnnouncementsCount).toBe(2)
  act(() => result.current.closePopover())
  await waitFor(() => expect(result.current.activeTab).toBe('notice'))
  expect(result.current.popoverOpen).toBe(true)
  expect(result.current.unreadNoticeCount).toBe(0)
})

it.each([
  { overlayLabel: 'an alert dialog', attributes: { role: 'alertdialog' } },
  { overlayLabel: 'a listbox', attributes: { role: 'listbox' } },
  {
    overlayLabel: 'a popover',
    attributes: { 'data-slot': 'popover-content' },
  },
])(
  'preserves focus in $overlayLabel and opens the latest Notice when it closes',
  async ({ attributes }) => {
    cacheNotice(notice)
    const overlay = document.createElement('div')
    for (const [name, value] of Object.entries(attributes)) {
      overlay.setAttribute(name, value)
    }
    overlay.tabIndex = -1
    document.body.append(overlay)
    overlay.focus()

    try {
      const { result } = renderHook(
        () => useNotifications({ autoOpenNotice: true }),
        {
          wrapper: Wrapper,
        }
      )
      expect(result.current.popoverOpen).toBe(false)
      expect(result.current.unreadNoticeCount).toBe(1)
      expect(overlay).toHaveFocus()

      const updatedNotice = `${notice} Plan for a brief interruption.`
      act(() => {
        cacheNotice(updatedNotice)
        overlay.remove()
      })
      await waitFor(() => expect(result.current.popoverOpen).toBe(true))
      expect(result.current.unreadNoticeCount).toBe(0)
      expect(result.current.notice).toBe(updatedNotice)
      expect(useNotificationStore.getState().lastReadNotice).toBe(updatedNotice)
    } finally {
      overlay.remove()
    }
  }
)

it.each([
  { overviewState: 'staying on the overview', leavesOverview: false },
  { overviewState: 'leaving the overview', leavesOverview: true },
])(
  'keeps the account menu focused on Notice arrival before $overviewState',
  async ({ leavesOverview }) => {
    const { respond } = deferNoticeResponse()
    const user = userEvent.setup()
    render(
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger>Account actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Profile</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
    const { result, rerender } = renderHook(
      ({ autoOpenNotice }) => useNotifications({ autoOpenNotice }),
      { initialProps: { autoOpenNotice: false }, wrapper: Wrapper }
    )

    screen.getByRole('button', { name: 'Account actions' }).focus()
    await user.keyboard('{Enter}')
    const profile = screen.getByRole('menuitem', { name: 'Profile' })
    await waitFor(() => expect(profile).toHaveFocus())

    rerender({ autoOpenNotice: true })
    await act(async () => respond({ success: true, data: notice }))
    await waitFor(() => expect(result.current.notice).toBe(notice))
    expect(result.current.popoverOpen).toBe(false)
    expect(result.current.unreadNoticeCount).toBe(1)
    expect(profile).toHaveFocus()

    if (leavesOverview) rerender({ autoOpenNotice: false })
    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    )
    if (leavesOverview) {
      expect(result.current.popoverOpen).toBe(false)
      expect(result.current.unreadNoticeCount).toBe(1)
      rerender({ autoOpenNotice: true })
    }
    await waitFor(() => expect(result.current.popoverOpen).toBe(true))
    expect(result.current.activeTab).toBe('notice')
    expect(result.current.unreadNoticeCount).toBe(0)
  }
)

it('honors Close Today for auto-open while allowing manual reading and preserving the last Notice through empty data', async () => {
  const today = new Date().toDateString()
  useNotificationStore.getState().setClosedUntilDate(today)
  cacheNotice(notice)
  const { result } = renderHook(
    () => useNotifications({ autoOpenNotice: true }),
    {
      wrapper: Wrapper,
    }
  )
  expect(result.current.popoverOpen).toBe(false)
  expect(result.current.unreadNoticeCount).toBe(1)

  act(() => result.current.setPopoverOpen(true))
  expect(result.current.activeTab).toBe('notice')
  expect(result.current.unreadNoticeCount).toBe(0)
  act(() => result.current.closePopover())
  act(() => cacheNotice(' \t '))
  await waitFor(() => expect(result.current.notice).toBe(''))
  expect(result.current.popoverOpen).toBe(false)
  expect(result.current.unreadAnnouncementsCount).toBe(2)
  expect(useNotificationStore.getState().lastReadNotice).toBe(notice)
  expect(useNotificationStore.getState().closedUntilDate).toBe(today)

  act(() => {
    useNotificationStore
      .getState()
      .setClosedUntilDate(new Date(2000, 0, 1).toDateString())
    cacheNotice(`${notice} Check the status page for updates.`)
  })
  await waitFor(() => expect(result.current.popoverOpen).toBe(true))
  expect(result.current.unreadNoticeCount).toBe(0)
})

it('keeps the active flag and the 20-item cap for dynamic announcements', async () => {
  cacheNotice('')
  const many = Array.from({ length: 21 }, (_, id) => ({ ...announcement, id }))
  client.setQueryData(STATUS_QUERY_KEY, {
    announcements_enabled: false,
    announcements: many,
  })
  const { result } = renderHook(
    () => useNotifications({ autoOpenNotice: true }),
    {
      wrapper: Wrapper,
    }
  )
  expect(result.current.announcements).toEqual([])
  expect(result.current.unreadCount).toBe(0)

  act(() => {
    client.setQueryData(STATUS_QUERY_KEY, {
      announcements_enabled: true,
      announcements: many,
    })
  })
  await waitFor(() => expect(result.current.unreadCount).toBe(20))
  expect(result.current.announcements).toEqual(many.slice(0, 20))
  expect(result.current.popoverOpen).toBe(false)
})
