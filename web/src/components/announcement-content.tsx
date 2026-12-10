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
import { ChevronRight, Megaphone } from 'lucide-react'
import type { ComponentProps, ReactNode, Ref } from 'react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { RichContent } from '@/components/rich-content'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DialogClose } from '@/components/ui/dialog'
import { IconBadge } from '@/components/ui/icon-badge'
import { getPreviewText } from '@/features/dashboard/lib/text'
import { toIntlLocale } from '@/i18n/languages'
import type { AnnouncementIdentity } from '@/lib/announcement'
import { getAnnouncementColorClass } from '@/lib/colors'
import { formatTimestampRelative } from '@/lib/format'
import { formatDateTimeObject } from '@/lib/time'
import { cn } from '@/lib/utils'

export function AnnouncementDialog({
  actions,
  ...props
}: Pick<
  ComponentProps<typeof Dialog>,
  | 'title'
  | 'titleRef'
  | 'trigger'
  | 'open'
  | 'onOpenChange'
  | 'finalFocus'
  | 'children'
> & { actions?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <Dialog
      {...props}
      showCloseButton={false}
      title={
        <>
          <IconBadge size='sm'>
            <Megaphone />
          </IconBadge>
          <span className='min-w-0 wrap-anywhere'>{props.title}</span>
        </>
      }
      contentClassName={cn(
        'bg-card text-card-foreground gap-2 overflow-hidden p-3 sm:p-4',
        'max-sm:top-auto max-sm:bottom-0 max-sm:max-h-[calc(100dvh-var(--dialog-inset-top,1rem))] max-sm:max-w-none max-sm:translate-y-0 max-sm:rounded-b-none',
        'max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:pl-[max(0.75rem,env(safe-area-inset-left))] max-sm:pr-[max(0.75rem,env(safe-area-inset-right))]'
      )}
      titleClassName='flex min-w-0 items-center gap-2.5 rounded-md text-lg leading-tight font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid'
      headerClassName='border-border border-b pr-0 pb-2'
      footerClassName='border-border mx-0 mb-0 flex-row flex-wrap items-center justify-end border-t bg-transparent px-0 pt-2 pb-0 [&>button]:h-auto [&>button]:min-h-9 [&>button]:max-w-full [&>button]:py-1.5 [&>button]:wrap-anywhere [&>button]:whitespace-normal sm:mx-0 sm:mb-0 sm:px-0 sm:pt-2 sm:pb-0'
      footer={
        <>
          {actions}
          <DialogClose render={<Button type='button' variant='outline' />}>
            {t('Close')}
          </DialogClose>
        </>
      }
    />
  )
}

function AnnouncementTime(props: { value: unknown; labeled?: boolean }) {
  const { t, i18n } = useTranslation()
  if (typeof props.value !== 'string' && !(props.value instanceof Date)) {
    return null
  }

  const date = new Date(props.value)
  const timestamp = date.getTime()
  if (Number.isNaN(timestamp)) return null

  const absolute = formatDateTimeObject(date)
  const age = Date.now() - timestamp
  let display = absolute
  if (!props.labeled && timestamp > 0 && age >= 0) {
    const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
    display =
      age < 60_000
        ? t('Just now')
        : formatTimestampRelative(timestamp, 'milliseconds', locale)
  }

  return (
    <time
      className='text-muted-foreground text-xs tabular-nums'
      dateTime={date.toISOString()}
      title={absolute}
    >
      {props.labeled && `${t('Published:')} `}
      {display}
    </time>
  )
}

export function AnnouncementRow(props: {
  item: AnnouncementIdentity
  unread: boolean
  onOpen: (row: HTMLButtonElement) => void
}) {
  const { t } = useTranslation()
  const title =
    typeof props.item.title === 'string' ? props.item.title.trim() : ''
  const content =
    typeof props.item.content === 'string' ? props.item.content : ''
  const extra = typeof props.item.extra === 'string' ? props.item.extra : ''
  const type = typeof props.item.type === 'string' ? props.item.type : undefined
  const preview = getPreviewText(content.trim() || extra, 160)

  return (
    <Button
      type='button'
      variant='ghost'
      className='focus-visible:ring-ring h-auto min-h-14 w-full justify-start gap-2.5 px-2.5 py-2.5 text-start whitespace-normal focus-visible:ring-2 focus-visible:ring-inset sm:gap-3 sm:px-3'
      onClick={(event) => props.onOpen(event.currentTarget)}
    >
      <span
        className={cn(
          'mt-1.5 size-2 shrink-0 self-start rounded-full',
          getAnnouncementColorClass(type)
        )}
        aria-hidden='true'
      />
      <span className='grid min-w-0 flex-1 gap-1.5'>
        <span
          className={cn(
            'line-clamp-2 wrap-anywhere',
            props.unread && 'font-semibold'
          )}
        >
          {title || preview || t('Announcement Details')}
        </span>
        {title && preview && preview !== title && (
          <span className='text-muted-foreground line-clamp-1 text-xs leading-relaxed font-normal wrap-anywhere'>
            {preview}
          </span>
        )}
        <span className='flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1'>
          <AnnouncementTime value={props.item.publishDate} />
          {props.unread && (
            <Badge
              variant='outline'
              className='text-muted-foreground h-auto max-w-full wrap-anywhere whitespace-normal'
            >
              {t('Unread')}
            </Badge>
          )}
        </span>
      </span>
      <ChevronRight
        className='text-muted-foreground size-4 shrink-0 rtl:rotate-180'
        aria-hidden='true'
      />
    </Button>
  )
}

export function AnnouncementDetails(props: {
  item: AnnouncementIdentity
  headingRef?: Ref<HTMLHeadingElement>
}) {
  const { t } = useTranslation()
  const title =
    typeof props.item.title === 'string' ? props.item.title.trim() : ''
  const content =
    typeof props.item.content === 'string' ? props.item.content : ''
  const extra = typeof props.item.extra === 'string' ? props.item.extra : ''

  return (
    <article
      aria-label={t('Announcement Details')}
      tabIndex={0}
      className='outline-ring grid min-w-0 gap-4 rounded-md p-1 focus-visible:outline-2 sm:gap-5'
    >
      {(title || props.headingRef || props.item.publishDate != null) && (
        <header className='grid min-w-0 gap-1.5'>
          {(title || props.headingRef) && (
            <h3
              ref={props.headingRef}
              tabIndex={props.headingRef ? -1 : undefined}
              className='focus-visible:outline-ring rounded-md text-lg leading-snug font-semibold wrap-anywhere outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid'
            >
              {title || t('Announcement Details')}
            </h3>
          )}
          <AnnouncementTime value={props.item.publishDate} labeled />
        </header>
      )}
      {content && (
        <section className='grid min-w-0 gap-2'>
          {!title && <h4 className='font-semibold'>{t('Content')}</h4>}
          <RichContent breaks content={content} />
        </section>
      )}
      {extra && (
        <section className='border-border grid min-w-0 gap-2 border-s-2 ps-3 sm:ps-4'>
          <h4 className='font-semibold'>{t('Additional Information')}</h4>
          <RichContent breaks content={extra} />
        </section>
      )}
    </article>
  )
}
