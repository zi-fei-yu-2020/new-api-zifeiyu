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
import { ArrowLeft, Bell } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  AnnouncementDetails,
  AnnouncementDialog,
  AnnouncementRow,
} from '@/components/announcement-content'
import { LoadingState } from '@/components/loading-state'
import { RichContent } from '@/components/rich-content'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useNotifications } from '@/hooks/use-notifications'
import { toIntlLocale } from '@/i18n/languages'
import {
  getAnnouncementKey,
  type AnnouncementIdentity,
} from '@/lib/announcement'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useNotificationStore } from '@/stores/notification-store'

function NotificationTabFallback(props: { loading: boolean; message: string }) {
  const { t } = useTranslation()
  if (props.loading) {
    return (
      <div role='status' className='flex justify-center px-3 py-2.5'>
        <LoadingState inline size='sm' message={t('Loading...')} />
      </div>
    )
  }

  return (
    <Empty className='px-3 py-2.5'>
      <EmptyHeader>
        <EmptyTitle className='text-muted-foreground'>
          {props.message}
        </EmptyTitle>
      </EmptyHeader>
    </Empty>
  )
}

export function NotificationCenter(props: {
  autoOpenNotice?: boolean
  className?: string
}) {
  const { t, i18n } = useTranslation()
  const notifications = useNotifications({
    autoOpenNotice: props.autoOpenNotice,
  })
  const setClosedUntilDate = useNotificationStore(
    (state) => state.setClosedUntilDate
  )
  const [selected, setSelected] = useState<AnnouncementIdentity | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const detailHeadingRef = useRef<HTMLHeadingElement>(null)
  const returnToRow = useRef<HTMLButtonElement | null>(null)
  const unreadCountId = useId()
  const {
    announcements,
    activeTab,
    loading,
    notice,
    popoverOpen,
    unreadCount,
  } = notifications
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const unreadDisplay = formatNumber(unreadCount, locale)
  const canMuteNotice =
    props.autoOpenNotice &&
    activeTab === 'notice' &&
    Boolean(notice) &&
    !selected

  useLayoutEffect(() => {
    if (!popoverOpen) return
    if (selected) {
      detailHeadingRef.current?.focus()
      return
    }

    const row = returnToRow.current
    if (!row) return
    returnToRow.current = null
    if (row.isConnected) {
      row.focus({ preventScroll: true })
      row.scrollIntoView({ block: 'center', inline: 'nearest' })
    } else {
      titleRef.current?.focus()
    }
  }, [popoverOpen, selected])

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSelected(null)
      returnToRow.current = null
    }
    notifications.setPopoverOpen(open)
  }

  return (
    <AnnouncementDialog
      open={popoverOpen}
      onOpenChange={handleOpenChange}
      titleRef={titleRef}
      finalFocus={triggerRef}
      title={t('Announcement center')}
      trigger={
        <Button
          ref={triggerRef}
          type='button'
          variant='ghost'
          size='icon-lg'
          className={cn(
            'text-muted-foreground focus-visible:ring-ring relative focus-visible:text-foreground focus-visible:ring-2',
            props.className
          )}
          aria-label={t('Notifications')}
          aria-describedby={unreadCount > 0 ? unreadCountId : undefined}
        >
          <Bell className='size-[1.125rem]' aria-hidden='true' />
          {unreadCount > 0 && (
            <>
              <span id={unreadCountId} className='sr-only'>
                {`${t('Unread')}: ${unreadDisplay}`}
              </span>
              <Badge
                aria-hidden='true'
                className='border-card absolute end-0 top-0 h-4 min-w-4 px-1 text-[10px] font-semibold tabular-nums'
              >
                {unreadCount > 99 ? '99+' : unreadDisplay}
              </Badge>
            </>
          )}
        </Button>
      }
      actions={
        <>
          {selected && (
            <Button
              type='button'
              variant='ghost'
              className='me-auto'
              onClick={() => setSelected(null)}
            >
              <ArrowLeft
                data-icon='inline-start'
                className='rtl:rotate-180'
                aria-hidden='true'
              />
              {t('Back')}
            </Button>
          )}
          {canMuteNotice && (
            <Button
              type='button'
              variant='ghost'
              onClick={() => {
                setClosedUntilDate(new Date().toDateString())
                handleOpenChange(false)
              }}
            >
              {t('Mute for today')}
            </Button>
          )}
        </>
      }
    >
      <div hidden={selected !== null}>
        <Tabs
          value={activeTab}
          className='gap-1'
          onValueChange={(value) => {
            if (value === 'notice' || value === 'announcements') {
              notifications.setActiveTab(value)
            }
          }}
        >
          <TabsList
            variant='line'
            className='bg-popover grid grid-cols-2 [@media(min-height:320px)]:sticky [@media(min-height:320px)]:top-0 [@media(min-height:320px)]:z-10'
          >
            <TabsTrigger
              value='notice'
              className='min-w-0 wrap-anywhere whitespace-normal focus-visible:ring-offset-0 focus-visible:ring-inset'
            >
              {t('Site notice')}
            </TabsTrigger>
            <TabsTrigger
              value='announcements'
              className='min-w-0 wrap-anywhere whitespace-normal focus-visible:ring-offset-0 focus-visible:ring-inset'
            >
              {t('Platform updates')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value='notice'>
            {notice ? (
              <RichContent
                breaks
                content={notice}
                className='px-1 py-2 sm:px-3'
              />
            ) : (
              <NotificationTabFallback
                loading={loading}
                message={t('No announcements at this time')}
              />
            )}
          </TabsContent>
          <TabsContent value='announcements'>
            {announcements.length > 0 ? (
              <ul className='divide-border divide-y'>
                {announcements.map((item) => (
                  <li key={getAnnouncementKey(item)}>
                    <AnnouncementRow
                      item={item}
                      unread={!notifications.isRead(item)}
                      onOpen={(row) => {
                        returnToRow.current = row
                        setSelected(item)
                        notifications.markAnnouncementAsRead(item)
                      }}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <NotificationTabFallback
                loading={loading}
                message={t('No system announcements')}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
      {selected && (
        <AnnouncementDetails item={selected} headingRef={detailHeadingRef} />
      )}
    </AnnouncementDialog>
  )
}
