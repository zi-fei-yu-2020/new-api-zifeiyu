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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, Crosshair, Move, Timer, Trophy, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { getSelf } from '@/lib/api'
import { formatNumber, formatQuota } from '@/lib/format'
import {
  getServerErrorSources,
  requireServerSuccess,
} from '@/lib/server-error-message'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import { getGameRewards, startGame, type GameStatus } from './api'
import { Arena } from './arena'
import { ArenaFrame, ArenaHealthBar, ArenaStat } from './arena-panel'
import { gameDuration, upgradePending } from './engine'
import { Leaderboard } from './leaderboard'
import { gameStatusQueryOptions } from './query-options'
import { UpgradePanel } from './upgrade-panel'
import { useGameSession } from './use-game-session'
import { WeeklyRewards } from './weekly-rewards'

// The daily challenge view, extracted verbatim from the former Game Center
// page body so the PvP tab can live beside it without behavior changes.
function countdown(milliseconds: number) {
  const s = Math.max(0, Math.ceil(milliseconds / 1000))
  return `${Math.floor(s / 3600)
    .toString()
    .padStart(2, '0')}:${Math.floor((s / 60) % 60)
    .toString()
    .padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`
}

// Owns the once-per-second tick so the rest of the page does not re-render
// with it, and asks for a fresh status once per reset boundary (retrying only
// slowly) instead of on every tick while the old day is still being served.
const RESET_REFETCH_RETRY_MS = 15_000
function ResetCountdown(props: {
  serverTime?: number
  updatedAt: number
  resetsAt?: number
  paused: boolean
  onReset: () => void
}) {
  const [clock, setClock] = useState(Date.now())
  const fired = useRef({ resetsAt: 0, at: 0 })
  const onReset = useRef(props.onReset)
  onReset.current = props.onReset
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const serverTime = props.serverTime
  const resetsAt = props.resetsAt
  let resetIn = 0
  if (serverTime !== undefined && resetsAt !== undefined) {
    resetIn = resetsAt - (serverTime + (clock - props.updatedAt))
  }
  const hasStatus = resetsAt !== undefined
  useEffect(() => {
    if (!hasStatus || resetIn > 0 || props.paused) return
    const last = fired.current
    const now = Date.now()
    if (last.resetsAt === resetsAt && now - last.at < RESET_REFETCH_RETRY_MS) {
      return
    }
    fired.current = { resetsAt: resetsAt ?? 0, at: now }
    onReset.current()
  }, [hasStatus, resetIn, props.paused, resetsAt])
  return <>{countdown(resetIn)}</>
}

export function DailyChallenge(props: { visible?: boolean }) {
  const visible = props.visible ?? true
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const status = useQuery(gameStatusQueryOptions)
  const rewards = useQuery({
    queryKey: ['game-rewards'],
    queryFn: getGameRewards,
    staleTime: 0,
    refetchInterval: 5000,
    refetchOnWindowFocus: 'always',
    meta: { errorToast: false },
  })
  const budgets = rewards.data?.budgets ?? status.data?.budgets
  const weeklyPrizes = [
    budgets?.weekly_first_quota ??
      Math.floor((budgets?.weekly_pool ?? 0) * 0.3),
    budgets?.weekly_second_quota ??
      Math.floor((budgets?.weekly_pool ?? 0) * 0.2),
    budgets?.weekly_third_quota ??
      Math.floor((budgets?.weekly_pool ?? 0) * 0.15),
  ]
  const session = useGameSession(() => {
    void queryClient.invalidateQueries({ queryKey: ['game-status'] })
    void queryClient.invalidateQueries({ queryKey: ['game-rankings'] })
    void queryClient.invalidateQueries({ queryKey: ['user'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['game-rewards'] })
  })
  const { run, display, input, install } = session
  const { data: statusData, refetch: refetchStatus } = status
  const [confirm, setConfirm] = useState<'start' | 'quit' | null>(null)
  const joystick = useRef<HTMLDivElement>(null)
  const arenaPanel = useRef<HTMLElement>(null)
  const [stick, setStick] = useState({ x: 0, y: 0 })
  const active = run?.status === 'running'
  useEffect(() => {
    if (active && window.matchMedia('(max-width: 639px)').matches) {
      arenaPanel.current?.scrollIntoView({ block: 'start' })
    }
  }, [active])
  const finished = !!run && !active
  const userId = useAuthStore((state) => state.auth.user?.id)
  const balance = useQuery({
    queryKey: ['game-balance', userId, run?.id],
    queryFn: async () => requireServerSuccess(await getSelf()).data,
    enabled: finished && !!userId,
    retry: 1,
    staleTime: 0,
  })
  useEffect(() => {
    const auth = useAuthStore.getState().auth
    if (
      balance.data?.id === userId &&
      auth.user?.id === userId &&
      balance.data
    ) {
      auth.setUser(balance.data)
    }
  }, [balance.data, userId])
  const available =
    !!(rewards.data?.enabled ?? status.data?.settings.enabled) &&
    !!budgets?.can_start &&
    !run
  const start = useMutation({
    mutationFn: startGame,
    onSuccess: (next) => {
      queryClient.setQueryData<GameStatus>(['game-status'], (current) =>
        current ? { ...current, run: next } : current
      )
      session.install(next)
      setConfirm(null)
    },
    onError: (error: Error) => {
      const sources = getServerErrorSources(error)
      if (
        sources.some(
          (source) =>
            source.message_key ===
              'The daily reward budget cannot cover another run' ||
            source.message ===
              'The daily reward budget cannot cover another run'
        )
      ) {
        toast.error(t('The daily reward budget cannot cover another run'))
        return
      }
      if (
        sources.some(
          (source) =>
            source.message_key === 'The daily challenge is currently closed' ||
            source.message === 'The daily challenge is currently closed'
        )
      ) {
        toast.error(t('The daily challenge is currently closed'))
        return
      }
      toast.error(t('Unable to start the daily challenge. Please try again'))
    },
  })
  useEffect(() => {
    if (statusData) install(statusData.run)
  }, [statusData, install])
  const seconds = Math.max(
    0,
    Math.ceil((gameDuration(display) - display.tick) / 10)
  )
  const canUpgrade =
    active &&
    (display.version >= 2
      ? upgradePending(display)
      : display.upgrades < Math.min(5, Math.floor(display.tick / 300)))
  let upgradeRules = t(
    'Choose an upgrade every 30 seconds with 1, 2 or 3. Stronger enemies arrive as time passes. Refreshing does not pause or reset your run.'
  )
  if (display.version >= 2) {
    upgradeRules = t(
      'At 20, 40 and 60 seconds, combat pauses for an upgrade. Choose with 1, 2 or 3 within 10 seconds; Repair is selected automatically. Leaving or refreshing does not reset your run.'
    )
  }
  if (display.version >= 3) {
    upgradeRules = t(
      'Upgrade at 20, 40 and 60 seconds: damage +2, move and fire rate +25% of base, or one extra target. Combat pauses for up to 10 seconds; Multishot is selected automatically.'
    )
  }
  let runTitle = t('Well played')
  if (run?.status === 'survived') runTitle = t('Challenge complete')
  if (run?.status === 'abandoned') runTitle = t('Run ended')
  let startLabel = t('Start today’s challenge')
  if (!(rewards.data?.enabled ?? status.data?.settings.enabled)) {
    startLabel = t('Challenge closed')
  }
  if (budgets && !budgets.can_start) {
    startLabel = t('Daily reward budget exhausted')
  }
  if (status.isPending) startLabel = t('Loading...')
  const firstReward = budgets?.first_token_quota ?? 0
  const additionalReward = budgets?.subsequent_token_quota ?? 0
  const runFirstReward = run?.first_token_quota ?? firstReward
  const runAdditionalReward = run?.subsequent_token_quota ?? additionalReward
  const hasDifferentRunRewards =
    !!run &&
    (runFirstReward !== firstReward || runAdditionalReward !== additionalReward)
  const pickupCount = run?.state.picked_tokens ?? 0
  const estimatedReward =
    pickupCount > 0
      ? runFirstReward + (pickupCount - 1) * runAdditionalReward
      : 0
  const connectionLabel =
    session.connection === 'reconnecting'
      ? t('Reconnecting. The challenge clock keeps running.')
      : t('{{count}} tokens · Reward {{reward}}', {
          count: formatNumber(pickupCount),
          reward: formatQuota(estimatedReward),
        })
  function moveStick(e: React.PointerEvent<HTMLDivElement>) {
    if (
      !active ||
      canUpgrade ||
      !e.currentTarget.hasPointerCapture(e.pointerId)
    ) {
      return
    }
    const rect = e.currentTarget.getBoundingClientRect(),
      dx = e.clientX - rect.left - rect.width / 2,
      dy = e.clientY - rect.top - rect.height / 2
    const length = Math.hypot(dx, dy),
      factor = Math.min(1, 34 / Math.max(1, length))
    setStick({ x: dx * factor, y: dy * factor })
    input.current.direction =
      length < 10
        ? 0
        : ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 10) % 8) + 1
  }
  return (
    <>
      <header className='mb-3 flex flex-wrap items-end justify-between gap-2.5 sm:mb-4 sm:gap-4'>
        <div className='min-w-0'>
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1.5'>
            <h2 className='text-2xl font-semibold tracking-tight sm:text-3xl'>
              {t('Token Survivor')}
            </h2>
            {statusData?.day && (
              <time
                dateTime={statusData.day}
                className='text-muted-foreground text-xs tabular-nums'
              >
                {statusData.day}
              </time>
            )}
          </div>
          <p className='text-muted-foreground mt-1 text-sm'>
            {t(
              display.version < 2
                ? 'Survive 180 seconds. Make your mark on the global leaderboard.'
                : 'Survive 90 seconds. Three upgrades. A tougher final wave.'
            )}
          </p>
        </div>
        <dl className='border-border flex max-w-full flex-wrap items-baseline gap-x-2.5 gap-y-1 border-s-2 ps-2.5'>
          <dt className='text-muted-foreground text-xs'>
            {t('Next daily challenge')}
          </dt>
          <dd className='text-foreground text-sm font-semibold tabular-nums'>
            <ResetCountdown
              serverTime={statusData?.server_time}
              updatedAt={status.dataUpdatedAt}
              resetsAt={statusData?.resets_at}
              paused={active}
              onReset={() => void refetchStatus()}
            />
          </dd>
          <dd className='text-muted-foreground text-xs'>UTC+8</dd>
        </dl>
      </header>
      {status.isError ? (
        <div
          role='alert'
          className='border-destructive/30 bg-card mb-5 rounded-xl border p-5'
        >
          <p className='text-destructive-emphasis'>
            {t('Unable to load the daily challenge')}
          </p>
          <Button
            variant='outline'
            onClick={() => void status.refetch()}
            className='mt-3'
          >
            {t('Retry')}
          </Button>
        </div>
      ) : null}
      <div className='grid items-start gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19.5rem)] lg:gap-5'>
        <section
          ref={arenaPanel}
          className='game-stage bg-card @container/arena isolate flex min-w-0 scroll-mt-[calc(var(--app-header-height)+0.5rem)] flex-col gap-3 rounded-2xl border p-2.5 sm:gap-4 sm:p-4'
          aria-label={t('Daily challenge')}
        >
          {active && (
            <>
              <StatusBadge
                variant='success'
                showDot
                copyable={false}
                className='text-success-emphasis h-auto self-start px-2 py-0.5 leading-normal wrap-anywhere whitespace-normal'
              >
                {t('Challenge in progress')}
              </StatusBadge>
              <dl className='divide-border grid grid-cols-3 divide-x overflow-hidden rounded-lg border'>
                <ArenaStat label={t('Score')}>
                  {formatNumber(display.score)}
                </ArenaStat>
                <ArenaStat
                  label={t('Time remaining')}
                  className='[&>dd]:text-primary'
                >
                  {Math.floor(seconds / 60)}:
                  {String(seconds % 60).padStart(2, '0')}
                </ArenaStat>
                <ArenaStat
                  label={t('Integrity')}
                  detail={
                    <ArenaHealthBar
                      label={t('Integrity')}
                      value={display.hp}
                      max={display.max_hp}
                    />
                  }
                >
                  {display.hp}
                </ArenaStat>
              </dl>
            </>
          )}
          {active && display.version >= 3 && (
            <div
              aria-label={t('Combat upgrades')}
              className='text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 px-1 text-xs tabular-nums sm:gap-x-4'
            >
              <span>{t('Damage {{value}}', { value: display.power })}</span>
              <span>
                {t('Move/fire {{value}}%', {
                  value: 100 + 25 * (display.haste ?? 0),
                })}
              </span>
              <span>
                {t('Targets {{count}}', {
                  count: 1 + (display.extra_targets ?? 0),
                })}
              </span>
            </div>
          )}
          <div
            className={cn(
              'game-playfield min-w-0',
              !active &&
                'grid items-center gap-3 @xl/arena:grid-cols-[minmax(0,3fr)_minmax(0,5fr)] @xl/arena:gap-4'
            )}
          >
            {!active && (
              <div className='border-border flex min-w-0 flex-col gap-2.5 border-s-2 ps-3 @xl/arena:justify-center @xl/arena:self-stretch @xl/arena:ps-4'>
                {finished ? (
                  <>
                    <Trophy
                      aria-hidden='true'
                      className='text-muted-foreground size-6'
                    />
                    <h3 className='text-lg font-semibold tracking-tight'>
                      {runTitle}
                    </h3>
                    <p className='text-muted-foreground text-sm leading-snug'>
                      {t(
                        'Your daily attempt has been used. Come back after the reset.'
                      )}
                    </p>
                    <p className='text-2xl font-semibold tabular-nums'>
                      {formatNumber(run.score)}{' '}
                      <span className='text-muted-foreground text-xs font-normal'>
                        {t('points')}
                      </span>
                    </p>
                    <p className='text-sm'>
                      {t('Quota awarded')}: {formatQuota(run.quota_awarded)}
                    </p>
                  </>
                ) : (
                  <>
                    <p className='text-foreground flex items-center gap-2 text-sm font-semibold'>
                      <Crosshair
                        aria-hidden='true'
                        className='text-muted-foreground size-4 shrink-0'
                      />
                      {t('One run per day')}
                    </p>
                    <p className='text-muted-foreground text-sm leading-relaxed'>
                      {t(
                        'Move, dodge, collect. Your weapon fires automatically.'
                      )}
                    </p>
                    <Button
                      className='h-auto min-h-11 w-full justify-between whitespace-normal'
                      disabled={
                        !available || status.isPending || start.isPending
                      }
                      onClick={() => setConfirm('start')}
                    >
                      {startLabel}
                      <ArrowUpRight aria-hidden='true' className='size-4' />
                    </Button>
                  </>
                )}
              </div>
            )}
            <ArenaFrame>
              <Arena
                state={session.state}
                input={input}
                active={active && visible}
                controlsDisabled={!!canUpgrade}
              />
              {canUpgrade && (
                <UpgradePanel
                  state={display}
                  onChoose={(choice) => {
                    input.current.upgrade = choice
                  }}
                />
              )}
            </ArenaFrame>
            {active && (
              <div className='game-touch-controls bg-card mt-2 items-center justify-between gap-2 rounded-xl border px-3 py-1.5 shadow-sm'>
                <div
                  ref={joystick}
                  role='group'
                  aria-label={t('Touch movement control')}
                  className='bg-muted after:border-border relative size-24 shrink-0 touch-none rounded-full border select-none after:pointer-events-none after:absolute after:inset-2 after:rounded-full after:border after:border-dashed'
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                    moveStick(e)
                  }}
                  onPointerMove={moveStick}
                  onPointerUp={(e) => {
                    e.currentTarget.releasePointerCapture(e.pointerId)
                    input.current.direction = 0
                    setStick({ x: 0, y: 0 })
                  }}
                  onPointerCancel={() => {
                    input.current.direction = 0
                    setStick({ x: 0, y: 0 })
                  }}
                >
                  <span
                    className='bg-card text-muted-foreground pointer-events-none absolute top-1/2 left-1/2 z-10 grid size-9 place-items-center rounded-full border shadow-sm'
                    style={{
                      transform: `translate(calc(-50% + ${stick.x}px),calc(-50% + ${stick.y}px))`,
                    }}
                  >
                    <Move aria-hidden='true' className='size-4' />
                  </span>
                </div>
                <div className='min-w-0 text-center'>
                  <Button
                    className='h-auto min-h-14 w-full min-w-24 touch-manipulation py-1.5 whitespace-normal'
                    disabled={!!canUpgrade || display.tick < display.dash_ready}
                    onPointerDown={() => {
                      input.current.dash = true
                    }}
                    onClick={() => {
                      input.current.dash = true
                    }}
                  >
                    <Zap className='size-4' />
                    {t('Dash')}
                  </Button>
                  <p className='text-muted-foreground mt-1 text-xs tabular-nums'>
                    {display.tick < display.dash_ready
                      ? `${((display.dash_ready - display.tick) / 10).toFixed(1)}s`
                      : t('Ready')}
                  </p>
                </div>
              </div>
            )}
          </div>
          {active && (
            <div className='text-muted-foreground flex min-h-8 flex-wrap items-center justify-between gap-2 px-1 text-xs'>
              <span aria-live='polite'>{connectionLabel}</span>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => setConfirm('quit')}
              >
                {t('End run')}
              </Button>
            </div>
          )}
          <section
            className='border-border grid gap-2 border-t px-1 pt-3 @xl/arena:grid-cols-[minmax(0,8rem)_minmax(0,1fr)] @xl/arena:gap-4'
            aria-label={t('How to play')}
          >
            <h3 className='pt-1 text-sm font-semibold'>{t('How to play')}</h3>
            <ul className='divide-border text-card-foreground min-w-0 divide-y text-sm leading-relaxed'>
              <li className='flex items-start gap-2.5 py-2 first:pt-1'>
                <Move
                  aria-hidden='true'
                  className='text-muted-foreground mt-0.5 size-4 shrink-0'
                />
                {t(
                  'WASD or arrow keys to move. Space to dash. On mobile, use the joystick and dash button.'
                )}
              </li>
              <li className='flex items-start gap-2.5 py-2'>
                <Timer
                  aria-hidden='true'
                  className='text-muted-foreground mt-0.5 size-4 shrink-0'
                />
                {upgradeRules}
              </li>
              <li className='flex items-start gap-2.5 py-2 last:pb-0'>
                <Trophy
                  aria-hidden='true'
                  className='text-warning mt-0.5 size-4 shrink-0'
                />
                {t(
                  'Daily reset at 00:00 UTC+8. Weekly prizes settle after Monday 00:05. Only first, second and third place receive weekly rewards. Ties go to the earliest finish.'
                )}
              </li>
            </ul>
          </section>
        </section>
        <aside className='flex min-w-0 flex-col gap-3 sm:gap-4'>
          <div className='bg-card divide-border divide-y rounded-2xl border'>
            <section className='p-3.5 sm:p-4'>
              <div className='flex items-center justify-between text-sm font-medium'>
                <span>{t('Pickup rewards')}</span>
                <Zap className='text-muted-foreground size-4' />
              </div>
              <p className='mt-3 text-2xl font-semibold tracking-tight tabular-nums'>
                {formatQuota(firstReward)}
              </p>
              <p className='text-muted-foreground mt-1 text-xs'>
                {t('First collected token')}
              </p>
              <div className='mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm'>
                <span>{t('Each additional token')}</span>
                <strong className='font-mono'>
                  {formatQuota(additionalReward)}
                </strong>
              </div>
              <p className='text-muted-foreground mt-3 text-xs leading-relaxed'>
                {t(
                  'Rewards are based on tokens collected, not token points. Your reward is credited when the run ends, including early exit.'
                )}
              </p>
              {hasDifferentRunRewards && (
                <p className='text-muted-foreground mt-3 border-t pt-3 text-xs leading-relaxed'>
                  {t(
                    'This run keeps its starting rules: {{first}} for the first token, then {{additional}} each. The amounts above apply to new runs.',
                    {
                      first: formatQuota(runFirstReward),
                      additional: formatQuota(runAdditionalReward),
                    }
                  )}
                </p>
              )}
              {run && (
                <div className='mt-4 border-t pt-3 text-sm'>
                  {t('Tokens collected')}: {formatNumber(pickupCount)}
                </div>
              )}
            </section>
            <WeeklyRewards
              prizes={weeklyPrizes}
              total={budgets?.weekly_pool ?? 0}
              enabled={budgets?.weekly_rewards_enabled}
              unavailable={rewards.isError}
              retry={() => void rewards.refetch()}
            />
          </div>
          <Leaderboard weeklyPrizes={weeklyPrizes} />
        </aside>
      </div>
      <ConfirmDialog
        open={confirm === 'start'}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
        title={t('Start your daily run?')}
        desc={t(
          'Starting uses today’s only attempt. Survive 90 seconds, with up to three 10-second upgrade pauses. Leaving or refreshing does not reset your run.'
        )}
        confirmText={t('Start challenge')}
        isLoading={start.isPending}
        handleConfirm={() => start.mutate()}
      />
      <ConfirmDialog
        open={confirm === 'quit'}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
        title={t('End this run?')}
        desc={t(
          run?.reward_version === 2
            ? 'Ending uses your daily attempt. Collected tokens are still rewarded, but this run will not be ranked.'
            : 'This uses your daily attempt. An abandoned run receives no quota and is not ranked.'
        )}
        confirmText={t('End run')}
        destructive
        handleConfirm={() => {
          void session.quit()
          setConfirm(null)
        }}
      />
    </>
  )
}
