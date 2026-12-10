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
import { Megaphone } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AnnouncementRow } from '@/components/announcement-content'
import { IconBadge } from '@/components/ui/icon-badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAnnouncements } from '@/features/dashboard/hooks/use-status-data'
import type { AnnouncementItem } from '@/features/dashboard/types'
import { getAnnouncementKey } from '@/lib/announcement'
import { useNotificationStore } from '@/stores/notification-store'

import { PanelWrapper } from '../ui/panel-wrapper'
import { AnnouncementDetailModal } from './announcement-detail-dialog'

export function AnnouncementsPanel() {
  const { t } = useTranslation()
  const { items: list, loading } = useAnnouncements()
  const readKeys = useNotificationStore((state) => state.readAnnouncementKeys)
  const markAnnouncementsRead = useNotificationStore(
    (state) => state.markAnnouncementsRead
  )
  const [selectedAnnouncement, setSelectedAnnouncement] =
    useState<AnnouncementItem | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const rowRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <PanelWrapper
        title={
          <span className='flex items-center gap-2'>
            <IconBadge
              size='sm'
              className='bg-secondary text-secondary-foreground'
            >
              <Megaphone />
            </IconBadge>
            {t('Announcements')}
          </span>
        }
        description={t('Latest platform updates and notices')}
        loading={loading}
        empty={!list.length}
        emptyMessage={t('No announcements at this time')}
        height='h-72'
        contentClassName='p-0'
      >
        <ScrollArea className='h-72'>
          <ul className='divide-border divide-y px-1 py-1'>
            {list.map((item) => {
              const key = getAnnouncementKey(item)
              return (
                <li key={key}>
                  <AnnouncementRow
                    item={item}
                    unread={!readKeys.includes(key)}
                    onOpen={(row) => {
                      rowRef.current = row
                      setSelectedAnnouncement(item)
                      setIsDialogOpen(true)
                      markAnnouncementsRead([key])
                    }}
                  />
                </li>
              )
            })}
          </ul>
        </ScrollArea>
      </PanelWrapper>

      <AnnouncementDetailModal
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        announcement={selectedAnnouncement}
        finalFocus={rowRef}
      />
    </>
  )
}
