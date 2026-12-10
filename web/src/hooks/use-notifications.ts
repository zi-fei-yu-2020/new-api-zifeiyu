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
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { useStatus } from '@/hooks/use-status'
import {
  getAnnouncementKey,
  type AnnouncementIdentity,
} from '@/lib/announcement'
import { getNotice } from '@/lib/api'
import { requireServerSuccess } from '@/lib/server-error-message'
import { useNotificationStore } from '@/stores/notification-store'

type NotificationTab = 'notice' | 'announcements'
type NoticeResponse = Awaited<ReturnType<typeof getNotice>>

const NOTICE_QUERY_KEY = ['notice'] as const
const INTERACTIVE_OVERLAY_SELECTOR = [
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]',
  'dialog[open], [data-slot="popover-content"]',
  '[aria-expanded="true"]:is([role="combobox"], [aria-haspopup="menu"], [aria-haspopup="listbox"], [aria-haspopup="dialog"], [aria-haspopup="true"])',
].join(', ')

function getNoticeContent(response: NoticeResponse | undefined): string {
  return response?.success ? (response.data?.trim() ?? '') : ''
}

function hasInteractiveOverlay(): boolean {
  return [...document.querySelectorAll(INTERACTIVE_OVERLAY_SELECTOR)].some(
    (overlay) => {
      if (overlay.closest('[hidden], dialog:not([open])')) return false
      // Base UI can restore focus when the closing transition completes.
      if (overlay.closest('[data-ending-style]')) return true
      return !overlay.closest('[inert], [aria-hidden="true"], [data-closed]')
    }
  )
}

export function useNotifications({
  autoOpenNotice = false,
}: { autoOpenNotice?: boolean } = {}) {
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<NotificationTab>('notice')
  const [viewedNotice, setViewedNotice] = useState('')
  const queryClient = useQueryClient()

  const {
    data: noticeResponse,
    fetchStatus: noticeFetchStatus,
    isLoading: noticeLoading,
    refetch: refetchNotice,
  } = useQuery({
    queryKey: NOTICE_QUERY_KEY,
    queryFn: async () => requireServerSuccess(await getNotice()),
    staleTime: 1000 * 60 * 5, // 5 minutes
  })

  const { status, loading: statusLoading } = useStatus()
  const announcementsEnabled = status?.announcements_enabled ?? false
  const announcements = useMemo<AnnouncementIdentity[]>(() => {
    if (!announcementsEnabled) return []
    return ((status?.announcements || []) as AnnouncementIdentity[]).slice(
      0,
      20
    )
  }, [announcementsEnabled, status?.announcements])
  const loading = noticeLoading || statusLoading

  const lastReadNotice = useNotificationStore((state) => state.lastReadNotice)
  const readAnnouncementKeys = useNotificationStore(
    (state) => state.readAnnouncementKeys
  )
  const closedUntilDate = useNotificationStore((state) => state.closedUntilDate)
  const markNoticeRead = useNotificationStore((state) => state.markNoticeRead)
  const markAnnouncementsRead = useNotificationStore(
    (state) => state.markAnnouncementsRead
  )

  const noticeContent = getNoticeContent(noticeResponse)
  const unreadNoticeCount =
    noticeContent && noticeContent !== lastReadNotice ? 1 : 0
  const isRead = useCallback(
    (item: AnnouncementIdentity) =>
      readAnnouncementKeys.includes(getAnnouncementKey(item)),
    [readAnnouncementKeys]
  )
  const unreadAnnouncementsCount = useMemo(
    () => announcements.filter((item) => !isRead(item)).length,
    [announcements, isRead]
  )

  useEffect(() => {
    if (
      popoverOpen &&
      activeTab === 'notice' &&
      noticeContent &&
      !viewedNotice
    ) {
      // Keep the displayed text stable for the rest of this reading session.
      setViewedNotice(noticeContent)
      markNoticeRead(noticeContent)
    }
  }, [popoverOpen, activeTab, noticeContent, viewedNotice, markNoticeRead])

  useEffect(() => {
    if (
      !autoOpenNotice ||
      popoverOpen ||
      noticeFetchStatus !== 'idle' ||
      unreadNoticeCount === 0 ||
      closedUntilDate === new Date().toDateString()
    ) {
      return
    }

    const tryOpenNotice = (): boolean => {
      // A closing overlay can notify us before a newer query result renders.
      const latest = queryClient.getQueryState<NoticeResponse>(NOTICE_QUERY_KEY)
      if (
        latest?.fetchStatus !== 'idle' ||
        getNoticeContent(latest.data) !== noticeContent
      ) {
        return true
      }

      // Another instance may already have opened the same Notice.
      const store = useNotificationStore.getState()
      if (store.lastReadNotice === noticeContent || store.isNoticeClosed()) {
        return true
      }
      if (hasInteractiveOverlay()) return false

      setActiveTab('notice')
      setViewedNotice(noticeContent)
      setPopoverOpen(true)
      store.markNoticeRead(noticeContent)
      return true
    }

    if (tryOpenNotice()) return
    const observer = new MutationObserver(() => {
      if (tryOpenNotice()) observer.disconnect()
    })
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: [
        'aria-expanded',
        'aria-hidden',
        'data-closed',
        'data-ending-style',
        'hidden',
        'inert',
        'open',
        'role',
      ],
    })
    return () => observer.disconnect()
  }, [
    autoOpenNotice,
    closedUntilDate,
    noticeContent,
    noticeFetchStatus,
    popoverOpen,
    queryClient,
    unreadNoticeCount,
  ])

  const markAnnouncementAsRead = useCallback(
    (item: AnnouncementIdentity) =>
      markAnnouncementsRead([getAnnouncementKey(item)]),
    [markAnnouncementsRead]
  )

  const handleTabChange = (tab: NotificationTab) => {
    if (tab !== activeTab) {
      setActiveTab(tab)
      setViewedNotice('')
    }
  }

  const handleOpenPopover = (tab?: NotificationTab) => {
    let nextTab = tab ?? activeTab
    if (!tab && !popoverOpen) {
      if (unreadNoticeCount > 0) nextTab = 'notice'
      else if (unreadAnnouncementsCount > 0) nextTab = 'announcements'
    }
    handleTabChange(nextTab)
    setPopoverOpen(true)
  }

  const closePopover = () => {
    setPopoverOpen(false)
    setViewedNotice('')
  }

  const handlePopoverOpenChange = (open: boolean) => {
    if (open) handleOpenPopover()
    else closePopover()
  }

  return {
    notice: viewedNotice || noticeContent,
    announcements,
    loading,
    unreadCount: unreadNoticeCount + unreadAnnouncementsCount,
    unreadNoticeCount,
    unreadAnnouncementsCount,
    popoverOpen,
    setPopoverOpen: handlePopoverOpenChange,
    activeTab,
    setActiveTab: handleTabChange,
    openPopover: handleOpenPopover,
    closePopover,
    refetchNotice,
    markAnnouncementAsRead,
    isRead,
  }
}
