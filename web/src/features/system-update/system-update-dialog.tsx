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
import { lazy, Suspense, type ReactElement } from 'react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { textColorMap } from '@/components/status-badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatTimestampToDate } from '@/lib/format'
import { cn } from '@/lib/utils'

import { getSystemReleaseUrl, parseSystemVersion } from './releases'
import {
  getUpdateErrorMessage,
  type useSystemUpdate,
} from './use-system-update'

const ReleaseMarkdown = lazy(() =>
  import('@/components/ui/markdown').then((module) => ({
    default: module.Markdown,
  }))
)

type SystemUpdateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger: ReactElement
  update: ReturnType<typeof useSystemUpdate>
}

export function SystemUpdateDialog(props: SystemUpdateDialogProps) {
  const { t } = useTranslation()
  const update = props.update
  const release = update.release
  const snapshot = update.snapshot
  const releaseUrl = release ? getSystemReleaseUrl(release) : null
  const isPrerelease =
    release &&
    (release.prerelease ||
      (parseSystemVersion(release.tag_name)?.stage ?? 3) < 3)
  const canIgnore = release && (update.hasUpdate || update.comparison === null)
  const highlightUpdate = update.hasUpdate && !update.isIgnored
  let statusText = t('Updates have not been checked yet.')
  if (update.checking) {
    statusText = t('Checking updates...')
  } else if (release) {
    if (update.isIgnored) {
      statusText = t('This version is ignored')
    } else if (update.comparison === null) {
      statusText = ''
    } else if (update.hasUpdate) {
      statusText = t('New version available: {{version}}', {
        version: release.tag_name,
      })
    } else {
      statusText = t('No newer version available.')
    }
  } else if (snapshot?.lastCheckedAt) {
    statusText = t('No releases found.')
  }

  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      trigger={props.trigger}
      title={t('System updates')}
      bodyClassName='flex min-w-0 flex-col gap-4'
      footerClassName='flex-row flex-wrap justify-end gap-2 py-2.5 sm:py-3 [@media(max-height:360px)]:max-h-[35dvh] [@media(max-height:360px)]:overflow-y-auto [&>[data-slot=button]]:h-auto [&>[data-slot=button]]:min-h-8 [&>[data-slot=button]]:max-w-full [&>[data-slot=button]]:py-1.5 [&>[data-slot=button]]:whitespace-normal [&>[data-slot=button]]:wrap-anywhere'
      footer={
        <>
          {(canIgnore || update.isIgnored) && (
            <Button
              type='button'
              variant='ghost'
              className='sm:me-auto'
              onClick={() => update.setIgnored(!update.isIgnored)}
            >
              {update.isIgnored
                ? t('Restore notifications')
                : t('Ignore this version')}
            </Button>
          )}
          <Button
            type='button'
            variant='outline'
            disabled={update.checking || !update.online}
            onClick={() => void update.checkNow()}
          >
            {update.checking ? t('Checking updates...') : t('Check again')}
          </Button>
          {releaseUrl && (
            <Button
              nativeButton={false}
              role='link'
              render={
                <a
                  href={releaseUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                />
              }
            >
              {t('Go to GitHub')}
            </Button>
          )}
        </>
      }
    >
      <dl className='bg-card border-border grid min-w-0 overflow-hidden rounded-xl border text-sm sm:grid-cols-2'>
        <div className='min-w-0 p-3.5 sm:p-4'>
          <dt className='text-muted-foreground text-xs'>
            {t('Current version')}
          </dt>
          <dd className='mt-1.5 font-mono text-base font-semibold wrap-anywhere'>
            {update.currentVersion || t('Unknown version')}
          </dd>
        </div>
        <div
          className={cn(
            'border-border min-w-0 border-t p-3.5 sm:border-s sm:border-t-0 sm:p-4',
            highlightUpdate && 'bg-info/10'
          )}
        >
          <dt className='text-muted-foreground text-xs'>
            {t('Latest version')}
          </dt>
          <dd className='mt-1.5 flex flex-wrap items-center gap-2 text-base font-semibold'>
            <span
              className={cn(
                'min-w-0 font-mono wrap-anywhere',
                highlightUpdate && textColorMap.info
              )}
            >
              {release?.tag_name || t('Unknown')}
            </span>
            {isPrerelease && (
              <Badge variant='warning'>{t('Pre-release')}</Badge>
            )}
          </dd>
        </div>
        {release?.published_at && (
          <div className='border-border flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t px-3.5 py-2.5 sm:col-span-2 sm:px-4'>
            <dt className='text-muted-foreground text-xs'>
              {t('Published at')}
            </dt>
            <dd className='text-xs tabular-nums'>
              {formatTimestampToDate(
                Date.parse(release.published_at),
                'milliseconds'
              )}
            </dd>
          </div>
        )}
      </dl>
      {statusText && (
        <p
          role='status'
          aria-live='polite'
          className={cn(
            'border-s-2 ps-3 text-sm wrap-anywhere',
            highlightUpdate && !update.checking
              ? cn('border-info font-medium', textColorMap.info)
              : 'text-muted-foreground border-border'
          )}
        >
          {statusText}
        </p>
      )}
      {!update.online && (
        <Alert>
          <AlertDescription>
            {t('You are offline. Updates will be checked when you reconnect.')}
          </AlertDescription>
        </Alert>
      )}
      {snapshot?.error && (
        <Alert variant='destructive'>
          <AlertDescription>
            {getUpdateErrorMessage(snapshot.error, t)}
            {release && (
              <p>{t('Showing the last successfully checked release.')}</p>
            )}
          </AlertDescription>
        </Alert>
      )}
      {props.open && release && (
        <Suspense fallback={<Skeleton className='h-24 w-full' />}>
          {release.body ? (
            <ReleaseMarkdown
              baseUrl={releaseUrl ?? undefined}
              className='border-border text-foreground min-w-0 border-t pt-4'
            >
              {release.body}
            </ReleaseMarkdown>
          ) : (
            <p className='text-muted-foreground text-sm'>
              {t('No release notes provided.')}
            </p>
          )}
        </Suspense>
      )}
    </Dialog>
  )
}
