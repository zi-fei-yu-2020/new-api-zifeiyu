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
import { useTranslation } from 'react-i18next'

import {
  StatusBadge,
  textColorMap,
  type StatusVariant,
} from '@/components/status-badge'
import { Progress } from '@/components/ui/progress'
import type {
  SystemTask,
  SystemTaskStatus,
} from '@/features/system-settings/types'
import { toIntlLocale } from '@/i18n/languages'
import { formatTimestampRelative, formatTimestampToDate } from '@/lib/format'
import { cn } from '@/lib/utils'

import { SYSTEM_TASK_TYPE_LABEL } from '../constants'

const TASK_STATUS_STYLE = {
  pending: {
    variant: 'warning',
    badge: 'border-warning/35 bg-warning/12',
    indicator: '[&_[data-slot=progress-indicator]]:bg-warning',
  },
  running: {
    variant: 'info',
    badge: 'border-info/35 bg-info/12',
    indicator: '[&_[data-slot=progress-indicator]]:bg-info',
  },
  succeeded: {
    variant: 'success',
    badge: 'border-success/35 bg-success/10',
    indicator: '[&_[data-slot=progress-indicator]]:bg-success',
  },
  failed: {
    variant: 'danger',
    badge: 'border-destructive/40 bg-destructive/12',
    indicator: '[&_[data-slot=progress-indicator]]:bg-destructive',
  },
} satisfies Record<
  SystemTaskStatus,
  { variant: StatusVariant; badge: string; indicator: string }
>

const TYPE_DISPLAY_ID: Record<string, string> = {
  midjourney_poll: 'drawing_task_poll',
}

function getProgress(task: SystemTask): number | null {
  const progress = (task.state as { progress?: unknown } | undefined)?.progress
  if (typeof progress !== 'number' || Number.isNaN(progress)) return null
  return Math.min(100, Math.max(0, progress))
}

type SystemTasksListProps = {
  tasks: SystemTask[]
  labelledBy: string
}

export function SystemTasksList(props: SystemTasksListProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.language)

  return (
    <div role='region' aria-labelledby={props.labelledBy} className='min-w-0'>
      <ul className='divide-border border-border bg-card @container divide-y rounded-xl border'>
        {props.tasks.map((task) => {
          const progress = getProgress(task)
          const statusStyle = TASK_STATUS_STYLE[task.status] ?? {
            variant: 'neutral' as const,
            badge: '',
            indicator: '',
          }
          return (
            <li
              key={task.task_id}
              className='grid min-w-0 items-start gap-3 px-3 py-4 @lg:grid-cols-[minmax(9rem,1fr)_minmax(0,2fr)] @lg:px-4'
            >
              <div className='min-w-0 space-y-1.5'>
                <p className='font-medium wrap-anywhere'>
                  {t(SYSTEM_TASK_TYPE_LABEL[task.type] ?? task.type)}
                </p>
                <div className='text-muted-foreground font-mono text-xs wrap-anywhere'>
                  {TYPE_DISPLAY_ID[task.type] ?? task.type}
                </div>
                <StatusBadge
                  variant={statusStyle.variant}
                  copyable={false}
                  showDot
                  className={cn(
                    'h-auto py-0.5 leading-normal wrap-anywhere whitespace-normal',
                    statusStyle.badge
                  )}
                >
                  {t(task.status)}
                </StatusBadge>
              </div>
              <dl className='grid min-w-0 grid-cols-2 gap-x-4 gap-y-3 @lg:grid-cols-3 [&_dt]:wrap-anywhere'>
                <div className='min-w-0'>
                  <dt className='text-muted-foreground text-xs'>
                    {t('Progress')}
                  </dt>
                  <dd className='mt-0.5 text-sm tabular-nums'>
                    {progress === null ? (
                      '-'
                    ) : (
                      <>
                        <span
                          className={cn(
                            'font-semibold',
                            textColorMap[statusStyle.variant]
                          )}
                        >
                          {progress}%
                        </span>
                        <Progress
                          value={progress}
                          aria-label={t('Progress')}
                          className={cn(
                            'mt-1 max-w-32 [&_[data-slot=progress-track]]:h-1.5',
                            statusStyle.indicator
                          )}
                        />
                      </>
                    )}
                  </dd>
                </div>
                <div className='min-w-0'>
                  <dt className='text-muted-foreground text-xs'>
                    {t('Executor')}
                  </dt>
                  <dd className='mt-0.5 font-mono text-xs wrap-anywhere'>
                    {task.locked_by || '-'}
                  </dd>
                </div>
                <div className='min-w-0'>
                  <dt className='text-muted-foreground text-xs'>
                    {t('Updated')}
                  </dt>
                  <dd
                    className='mt-0.5 text-xs wrap-anywhere tabular-nums'
                    title={formatTimestampToDate(task.updated_at)}
                  >
                    {formatTimestampRelative(
                      task.updated_at,
                      'seconds',
                      locale
                    )}
                  </dd>
                </div>
                {task.error && (
                  <div className='border-destructive/55 col-span-full min-w-0 border-s-2 ps-2'>
                    <dt className='text-muted-foreground text-xs'>
                      {t('Detail')}
                    </dt>
                    <dd className='text-destructive-emphasis mt-0.5 text-xs wrap-anywhere'>
                      {task.error}
                    </dd>
                  </div>
                )}
              </dl>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
