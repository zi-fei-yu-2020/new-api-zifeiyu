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
import { AlertTriangle, Server, Trash2 } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { StatusBadge, type StatusVariant } from '@/components/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { Spinner } from '@/components/ui/spinner'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { toIntlLocale } from '@/i18n/languages'
import {
  formatNumber,
  formatTimestampRelative,
  formatTimestampToDate,
} from '@/lib/format'
import { cn } from '@/lib/utils'

import {
  nodeSyncState,
  registeredSyncTopics,
  syncTopicLabel,
  type NodeSyncState,
} from '../lib/node-sync'
import type { NodeSync, SystemInstance, SystemInstanceStatus } from '../types'

const INSTANCE_STATUS_STYLE = {
  online: { variant: 'success', className: 'border-success/35 bg-success/10' },
  stale: { variant: 'warning', className: 'border-warning/40 bg-warning/15' },
} satisfies Record<
  SystemInstanceStatus,
  { variant: StatusVariant; className: string }
>

function formatStorageBytes(
  bytes: number | undefined,
  locale?: string
): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes)) return '-'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const unit = Math.floor(
    Math.log(Math.max(1, Math.abs(bytes))) / Math.log(1024)
  )
  const index = Math.min(unit, units.length - 1)
  const value = bytes / 1024 ** index
  return `${formatNumber(value, locale, index === 0 ? 0 : 1)} ${units[index]}`
}

type ResourceGaugeProps = {
  locale?: string
  label: string
  value?: number
  tooltip?: ReactNode
}

function ResourceGauge(props: ResourceGaugeProps) {
  const reading =
    typeof props.value === 'number' && Number.isFinite(props.value)
      ? props.value
      : null
  const percent = reading === null ? null : Math.max(0, Math.min(100, reading))
  let indicator = '[&_[data-slot=progress-indicator]]:bg-neutral'
  let valueStyle = ''
  if (percent !== null && percent >= 90) {
    indicator = '[&_[data-slot=progress-indicator]]:bg-destructive'
    valueStyle = 'text-destructive-emphasis font-semibold'
  } else if (percent !== null && percent >= 70) {
    indicator = '[&_[data-slot=progress-indicator]]:bg-warning'
    valueStyle = 'text-warning-emphasis font-semibold'
  }

  return (
    <div className='min-w-0'>
      <dt className='text-muted-foreground flex min-h-5 items-center text-xs wrap-anywhere'>
        {props.tooltip ? (
          <Tooltip>
            <TooltipTrigger className='rounded-sm text-start underline decoration-dotted underline-offset-4 focus-visible:ring-2 focus-visible:outline-none'>
              {props.label}
            </TooltipTrigger>
            <TooltipContent className='max-w-72'>
              {props.tooltip}
            </TooltipContent>
          </Tooltip>
        ) : (
          props.label
        )}
      </dt>
      <dd className='mt-0.5 flex min-w-0 items-center gap-x-2 gap-y-1 @md:flex-wrap'>
        {reading !== null ? (
          <>
            <span
              className={cn(
                'min-w-0 font-mono text-sm wrap-anywhere tabular-nums',
                valueStyle
              )}
            >
              {formatNumber(reading, props.locale, 1)}%
            </span>
            <Progress
              value={percent}
              aria-label={props.label}
              className={cn(
                'min-w-8 flex-1 [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:border-0 [&_[data-slot=progress-track]]:bg-muted @md:basis-full',
                indicator
              )}
            />
          </>
        ) : (
          <span className='text-muted-foreground font-mono text-sm'>-</span>
        )}
      </dd>
    </div>
  )
}

const SYNC_BADGE_CLASS_NAME: Record<NodeSyncState, string> = {
  synced: 'border-success/35 bg-success/10 text-success-emphasis',
  updating: 'border-info/35 bg-info/10 text-foreground [&>svg]:text-info',
  failed: 'border-destructive/40 bg-destructive/12 text-destructive-emphasis',
}

type SyncCellProps = {
  instance: SystemInstance
  sync?: NodeSync
}

/** Whether a node has loaded the latest settings, channels, plugins and so on. */
function SyncCell(props: SyncCellProps) {
  const { t } = useTranslation()
  const node = props.sync?.nodes.find(
    (item) => item.node_name === props.instance.node_name
  )
  if (
    !props.sync ||
    !node ||
    props.instance.status !== 'online' ||
    !props.instance.info?.sync
  ) {
    return <span className='text-muted-foreground text-xs'>-</span>
  }
  const stateText: Record<NodeSyncState, string> = {
    synced: t('Synced'),
    updating: t('Updating'),
    failed: t('Update failed'),
  }
  const topics = registeredSyncTopics(props.sync)
  const state = nodeSyncState(node, topics)

  return (
    <TooltipProvider delay={100}>
      <Tooltip>
        <TooltipTrigger className='inline-flex max-w-full min-w-0 rounded-full focus-visible:ring-2 focus-visible:outline-none'>
          <Badge
            variant='secondary'
            className={cn(
              'h-auto max-w-full gap-1.5 wrap-anywhere whitespace-normal',
              SYNC_BADGE_CLASS_NAME[state]
            )}
          >
            {state === 'updating' ? (
              <Spinner aria-hidden='true' />
            ) : (
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  state === 'failed' ? 'bg-destructive' : 'bg-success'
                )}
                aria-hidden='true'
              />
            )}
            {stateText[state]}
          </Badge>
        </TooltipTrigger>
        <TooltipContent className='max-w-80'>
          <ul className='space-y-1.5 text-xs'>
            {topics.map((topic) => {
              const entry = node.topics[topic]
              return (
                <li key={topic}>
                  <div className='flex justify-between gap-6'>
                    <span>{syncTopicLabel(topic, t)}</span>
                    <span className='font-medium'>
                      {stateText[nodeSyncState(node, [topic])]}
                    </span>
                  </div>
                  {entry?.error && (
                    <div className='mt-0.5 text-sm leading-relaxed wrap-anywhere'>
                      {entry.error}
                    </div>
                  )}
                  {Object.entries(entry?.errors ?? {}).map(([key, message]) => (
                    <div
                      key={key}
                      className='mt-0.5 text-sm leading-relaxed wrap-anywhere'
                    >
                      {key}: {message}
                    </div>
                  ))}
                </li>
              )
            })}
          </ul>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

type SystemInstancesListProps = {
  labelledBy: string
  instances: SystemInstance[]
  sync?: NodeSync
  deletingNodeName: string | null
  isDeletingInstance: boolean
  onDeleteStaleInstance: (instance: SystemInstance) => void
}

export function SystemInstancesList(props: SystemInstancesListProps) {
  return (
    <TooltipProvider delay={100}>
      <ul
        role='list'
        aria-labelledby={props.labelledBy}
        className='border-border bg-card divide-border @container min-w-0 divide-y overflow-hidden rounded-xl border'
      >
        {props.instances.map((instance) => (
          <li key={instance.node_name} className='min-w-0'>
            <SystemInstanceRow
              instance={instance}
              sync={props.sync}
              deleting={
                props.isDeletingInstance &&
                props.deletingNodeName === instance.node_name
              }
              deleteDisabled={props.isDeletingInstance}
              onDelete={() => props.onDeleteStaleInstance(instance)}
            />
          </li>
        ))}
      </ul>
    </TooltipProvider>
  )
}

function SystemInstanceRow(props: {
  instance: SystemInstance
  sync?: NodeSync
  deleting: boolean
  deleteDisabled: boolean
  onDelete: () => void
}) {
  const { t, i18n } = useTranslation()
  const titleId = useId()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const instance = props.instance
  const statusStyle = INSTANCE_STATUS_STYLE[instance.status] ?? {
    variant: 'neutral' as const,
    className: '',
  }
  const name = instance.info?.node?.name || instance.node_name
  const host = instance.info?.host?.hostname
  const runtime = instance.info?.runtime
  const platform = [runtime?.goos, runtime?.goarch].filter(Boolean).join('/')
  const isMaster = instance.info?.role?.is_master
  const resources = instance.info?.resources
  const storage = resources?.storage

  return (
    <article
      aria-labelledby={titleId}
      className='grid min-w-0 gap-x-6 gap-y-4 px-3 py-4 @lg:px-5 @4xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @4xl:py-5'
    >
      <header className='flex min-w-0 items-start justify-between gap-3 @4xl:col-span-2'>
        <div className='flex min-w-0 items-start gap-2.5'>
          <span className='text-muted-foreground grid size-8 shrink-0 place-items-center'>
            <Server aria-hidden='true' className='size-4' />
          </span>
          <div className='min-w-0'>
            <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
              <h4
                id={titleId}
                className='text-base leading-snug font-semibold tracking-tight wrap-anywhere'
              >
                {name}
              </h4>
              {instance.info?.node?.should_configure_manually === true && (
                <NodeNameNotice />
              )}
            </div>
            {host && host !== name && (
              <div className='text-muted-foreground mt-0.5 font-mono text-xs wrap-anywhere'>
                {host}
              </div>
            )}
          </div>
        </div>
        {instance.status === 'stale' && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type='button'
                  variant='destructive'
                  size='icon-sm'
                  disabled={props.deleteDisabled}
                  onClick={props.onDelete}
                  aria-label={t('Delete stale instance')}
                />
              }
            >
              {props.deleting ? (
                <Spinner aria-hidden='true' />
              ) : (
                <Trash2 aria-hidden='true' />
              )}
            </TooltipTrigger>
            <TooltipContent>{t('Delete stale instance')}</TooltipContent>
          </Tooltip>
        )}
      </header>
      <dl className='grid min-w-0 grid-cols-2 content-start gap-x-4 gap-y-3 @2xl:grid-cols-3'>
        <InstanceFact label={t('Status')}>
          <StatusBadge
            variant={statusStyle.variant}
            copyable={false}
            showDot
            className={cn(
              'h-auto py-0.5 leading-normal wrap-anywhere whitespace-normal',
              statusStyle.className
            )}
          >
            {t(instance.status)}
          </StatusBadge>
        </InstanceFact>
        <InstanceFact label={t('Sync status')}>
          <SyncCell instance={instance} sync={props.sync} />
        </InstanceFact>
        <InstanceFact label={t('Role')}>
          {typeof isMaster === 'boolean' ? (
            <Tooltip>
              <TooltipTrigger className='rounded-sm text-start underline decoration-dotted underline-offset-4 focus-visible:ring-2 focus-visible:outline-none'>
                {isMaster ? t('Master node') : t('Worker node')}
              </TooltipTrigger>
              <TooltipContent className='max-w-72'>
                {isMaster
                  ? t('Master instances run scheduled background tasks.')
                  : t(
                      'Worker instances do not run master-only background tasks.'
                    )}
              </TooltipContent>
            </Tooltip>
          ) : (
            '-'
          )}
        </InstanceFact>
        {runtime?.version && (
          <InstanceFact label={t('Version')}>
            <code>{runtime.version}</code>
          </InstanceFact>
        )}
        {platform && (
          <InstanceFact label={t('Runtime')}>
            <code>{platform}</code>
          </InstanceFact>
        )}
        <InstanceFact label={t('Started')}>
          {formatTimestampToDate(instance.started_at)}
        </InstanceFact>
        <InstanceFact label={t('Last Seen')}>
          <span title={formatTimestampToDate(instance.last_seen_at)}>
            {formatTimestampRelative(instance.last_seen_at, 'seconds', locale)}
          </span>
        </InstanceFact>
      </dl>
      <dl className='border-border grid min-w-0 grid-cols-1 content-start gap-x-4 gap-y-3 border-t pt-3 @md:grid-cols-3 @4xl:border-s @4xl:border-t-0 @4xl:ps-5 @4xl:pt-0'>
        <ResourceGauge
          locale={locale}
          label={t('CPU')}
          value={resources?.cpu?.usage_percent}
        />
        <ResourceGauge
          locale={locale}
          label={t('Memory')}
          value={resources?.memory?.usage_percent}
        />
        <ResourceGauge
          locale={locale}
          label={t('Storage')}
          value={storage?.used_percent}
          tooltip={
            storage && (
              <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs'>
                <dt>{t('Used')}</dt>
                <dd className='font-mono'>
                  {formatStorageBytes(storage.used_bytes, locale)}
                </dd>
                <dt>{t('Free')}</dt>
                <dd className='font-mono'>
                  {formatStorageBytes(storage.free_bytes, locale)}
                </dd>
                <dt>{t('Total')}</dt>
                <dd className='font-mono'>
                  {formatStorageBytes(storage.total_bytes, locale)}
                </dd>
              </dl>
            )
          }
        />
      </dl>
    </article>
  )
}

function InstanceFact(props: { label: string; children: ReactNode }) {
  return (
    <div className='min-w-0'>
      <dt className='text-muted-foreground text-xs wrap-anywhere'>
        {props.label}
      </dt>
      <dd className='mt-0.5 text-sm leading-normal wrap-anywhere tabular-nums'>
        {props.children}
      </dd>
    </div>
  )
}

function NodeNameNotice() {
  const { t } = useTranslation()
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant='ghost'
            size='icon-sm'
            className='text-warning-emphasis'
            aria-label={t('Configure NODE_NAME')}
          />
        }
      >
        <AlertTriangle aria-hidden='true' />
      </PopoverTrigger>
      <PopoverContent align='start' className='w-80 max-w-[calc(100vw-2rem)]'>
        <PopoverHeader>
          <PopoverTitle>{t('Configure NODE_NAME')}</PopoverTitle>
          <PopoverDescription>
            {t(
              'This instance is using an automatic hostname. Set NODE_NAME to a stable unique value for multi-instance management.'
            )}
          </PopoverDescription>
        </PopoverHeader>
        <div className='space-y-2 text-xs'>
          <div>
            <div className='mb-1 font-medium'>{t('Example')}</div>
            <code className='bg-muted block rounded-md px-2 py-1.5 font-mono text-xs break-all'>
              NODE_NAME=new-api-master-1
            </code>
          </div>
          <p className='text-muted-foreground'>
            {t(
              'Use a different stable value for each instance, then restart the service.'
            )}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  )
}
