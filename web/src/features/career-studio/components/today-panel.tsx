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
import { Check, RefreshCw } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber } from '@/lib/format'
import { useCareerStudioStore } from '@/stores/career-studio-store'

import { planToday } from '../api'
import {
  localToday,
  useCareerWorkspace,
  type CareerModelState,
} from '../hooks/use-career'
import { useCoachAction } from '../hooks/use-coach-action'
import { applicationStats, completedStreak, ruleBasedTasks } from '../lib/stats'
import type { DailyTask } from '../types'
import { CoachRun } from './coach-run'
import { Insights, StatTiles } from './stats-view'

function taskList(titles: string[]): DailyTask[] {
  return titles.map((title, index) => ({
    id: `${Date.now()}-${index}`,
    title,
    done: false,
  }))
}

type TodayPanelProps = { modelState: CareerModelState }

export function TodayPanel(props: TodayPanelProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const { userId, workspace, completedDays } = useCareerWorkspace()
  const setDaily = useCareerStudioStore((state) => state.setDaily)
  const toggleTask = useCareerStudioStore((state) => state.toggleTask)
  const action = useCoachAction(props.modelState)
  const today = localToday()
  const stats = useMemo(
    () => applicationStats(workspace.applications, today),
    [workspace.applications, today]
  )
  const rejected = workspace.applications.filter(
    (item) => item.status === 'rejected'
  ).length
  const daily = workspace.daily?.day === today ? workspace.daily : null
  const streak = completedStreak(completedDays, today)
  const ruleTasks = ruleBasedTasks(
    !!workspace.profile.resume.trim(),
    stats.interviewing,
    stats.thisWeek,
    rejected
  )
  const ruleKey = ruleTasks.join('|')

  useEffect(() => {
    if (!userId || daily) return
    setDaily(userId, { day: today, tasks: taskList(ruleKey.split('|')) })
  }, [daily, ruleKey, setDaily, today, userId])

  const done = daily?.tasks.filter((task) => task.done).length ?? 0
  const total = daily?.tasks.length ?? 0
  const progressText = `${formatNumber(done, locale)} / ${formatNumber(total, locale)}`

  return (
    <div className='grid gap-5 sm:gap-6'>
      <Card
        role='region'
        aria-labelledby='career-today-title'
        className='career-plan gap-0 overflow-visible py-0'
      >
        <CardHeader className='career-plan-heading flex flex-wrap items-center justify-between gap-x-5 gap-y-3 py-4 sm:p-5'>
          <div className='min-w-0 flex-1 basis-64'>
            <h2
              id='career-today-title'
              className='text-xl leading-snug font-semibold tracking-tight sm:text-2xl'
            >
              {t("Today's three tasks")}
            </h2>
            <p className='text-muted-foreground mt-1 max-w-[58ch] text-sm leading-relaxed'>
              {t(
                'You do not have to solve everything. Finish these three and today counts as a win.'
              )}
            </p>
          </div>
          {(total > 0 || streak > 0) && (
            <div className='grid w-full max-w-24 shrink-0 gap-1.5 sm:max-w-28'>
              {total > 0 && (
                <Progress
                  className='career-plan-progress group/plan'
                  aria-labelledby='career-today-title'
                  value={done}
                  max={total}
                  getAriaValueText={() => progressText}
                >
                  <span
                    aria-hidden='true'
                    className='text-info group-data-complete/plan:text-success-emphasis text-lg leading-none font-semibold tabular-nums'
                  >
                    <bdi>{progressText}</bdi>
                  </span>
                </Progress>
              )}
              {streak > 0 && (
                <p className='text-muted-foreground text-xs leading-snug'>
                  {t('{{count}}-day streak', { count: streak })}
                </p>
              )}
            </div>
          )}
        </CardHeader>
        <CardContent className='grid gap-3 pt-1 pb-4 sm:px-5 sm:pb-5'>
          <ul className='divide-border divide-y pb-1'>
            {daily?.tasks.map((task) => (
              <li key={task.id}>
                <Button
                  type='button'
                  variant='ghost'
                  aria-pressed={task.done}
                  onClick={() => toggleTask(userId, task.id)}
                  className='text-foreground hover:bg-muted/65 h-auto min-h-12 w-full justify-start gap-3 px-1.5 py-2.5 text-start leading-relaxed whitespace-normal'
                >
                  <span
                    aria-hidden='true'
                    className='border-input bg-card group-aria-pressed/button:border-success group-aria-pressed/button:bg-success/15 group-aria-pressed/button:text-success-emphasis flex size-5 shrink-0 items-center justify-center rounded-sm border'
                  >
                    {task.done && <Check className='size-3.5' />}
                  </span>
                  <span className='group-aria-pressed/button:text-muted-foreground min-w-0 group-aria-pressed/button:line-through'>
                    {t(task.title)}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
          {daily && done === total && (
            <StatusBadge
              role='status'
              variant='success'
              showDot
              copyable={false}
              size='lg'
              className='h-auto py-1 leading-normal whitespace-normal'
            >
              {t('All three done. Well played today.')}
            </StatusBadge>
          )}
          <CoachRun
            action={action}
            label={t('Plan with AI')}
            disabled={!props.modelState.target}
            onRun={() =>
              void action.run({
                screen: [],
                request: (target, signal) =>
                  planToday(
                    target,
                    workspace.profile,
                    JSON.stringify({
                      total: stats.total,
                      lastSevenDays: stats.thisWeek,
                      interviewing: stats.interviewing,
                      offers: stats.offers,
                      rejected,
                      interviewRate: stats.interviewRate,
                    }),
                    signal
                  ),
                onResult: (titles) => {
                  const kept = daily?.tasks.filter((task) => task.done) ?? []
                  setDaily(userId, {
                    day: today,
                    tasks: [...kept, ...taskList(titles)].slice(
                      0,
                      Math.max(3, kept.length)
                    ),
                  })
                },
              })
            }
          >
            <Button
              variant='ghost'
              className='h-auto min-h-11 max-w-full whitespace-normal'
              onClick={() =>
                setDaily(userId, {
                  day: today,
                  tasks: [
                    ...(daily?.tasks.filter((task) => task.done) ?? []),
                    ...taskList(ruleTasks),
                  ].slice(0, 3),
                })
              }
            >
              <RefreshCw aria-hidden='true' />
              {t('Reset unfinished tasks')}
            </Button>
          </CoachRun>
        </CardContent>
      </Card>
      <section className='grid gap-2.5' aria-labelledby='career-week-title'>
        <h2 id='career-week-title' className='text-base font-semibold'>
          {t('This week')}
        </h2>
        <StatTiles stats={stats} />
        <Insights stats={stats} />
      </section>
    </div>
  )
}
