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

import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import type {
  SystemTask,
  SystemTaskStatus,
} from '@/features/system-settings/types'
import { toIntlLocale } from '@/i18n/languages'
import { formatTimestampRelative, formatTimestampToDate } from '@/lib/format'
import { cn } from '@/lib/utils'

import { SYSTEM_TASK_TYPE_LABEL } from '../constants'

const STATUS_VARIANT: Record<SystemTaskStatus, 'secondary' | 'destructive'> = {
  pending: 'secondary',
  running: 'secondary',
  succeeded: 'secondary',
  failed: 'destructive',
}

const STATUS_CLASS_NAME: Record<SystemTaskStatus, string> = {
  pending: 'bg-warning/10 text-foreground',
  running: 'bg-info/10 text-foreground',
  succeeded: 'bg-success/10 text-foreground',
  failed: '',
}

const STATUS_DOT_CLASS_NAME: Record<SystemTaskStatus, string> = {
  pending: 'bg-warning',
  running: 'bg-info',
  succeeded: 'bg-success',
  failed: 'bg-destructive',
}

const PROGRESS_BAR_CLASS_NAME: Record<SystemTaskStatus, string> = {
  pending: '[&_[data-slot=progress-indicator]]:bg-warning',
  running: '[&_[data-slot=progress-indicator]]:bg-info',
  succeeded: '[&_[data-slot=progress-indicator]]:bg-success',
  failed: '[&_[data-slot=progress-indicator]]:bg-destructive',
}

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
                <Badge
                  variant={STATUS_VARIANT[task.status]}
                  className={cn(
                    'h-auto max-w-full gap-1.5 wrap-anywhere whitespace-normal',
                    STATUS_CLASS_NAME[task.status]
                  )}
                >
                  <span
                    className={cn(
                      'size-1.5 shrink-0 rounded-full',
                      STATUS_DOT_CLASS_NAME[task.status]
                    )}
                    aria-hidden='true'
                  />
                  {t(task.status)}
                </Badge>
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
                        <span>{progress}%</span>
                        <Progress
                          value={progress}
                          aria-label={t('Progress')}
                          className={cn(
                            'mt-1 max-w-32 [&_[data-slot=progress-track]]:h-1.5',
                            PROGRESS_BAR_CLASS_NAME[task.status]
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
