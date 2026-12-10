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
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Move, Swords, Timer, Trophy, Users, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyButton } from '@/components/copy-button'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { IconBadge } from '@/components/ui/icon-badge'
import { Input } from '@/components/ui/input'
import { toIntlLocale } from '@/i18n/languages'
import { api } from '@/lib/api'
import {
  formatNumber,
  formatQuota,
  getEditableQuotaStep,
  parseQuotaFromDollars,
  quotaUnitsToDollars,
} from '@/lib/format'
import { cn } from '@/lib/utils'

import { ArenaFrame, ArenaHealthBar, ArenaStat } from '../arena-panel'
import { pvpStatusQueryOptions } from '../query-options'
import {
  createPvPFriendly,
  joinPvPFriendly,
  joinPvPQueue,
  leavePvPQueue,
  listPvPMatches,
  type PvPMatchView,
  type PvPStatus,
} from './api'
import { DuelArena } from './duel-arena'
import { DUEL_DURATION } from './duel-engine'
import { DuelReplay } from './replay'
import { useDuelSession } from './use-duel-session'

// The backend sends this English placeholder for a removed opponent.
const DELETED_ACCOUNT = 'Deleted account'

function playerName(name: string, t: (key: string) => string) {
  return name === DELETED_ACCOUNT ? t(DELETED_ACCOUNT) : name
}

function opponentLabel(match: PvPMatchView, t: (key: string) => string) {
  if (!match.opponent.id) return t('Waiting for an opponent')
  return playerName(match.opponent.display_name || match.opponent.name, t)
}

function duelResult(winnerSlot: number, mySlot: number) {
  if (winnerSlot === 3) return 'draw'
  return winnerSlot === mySlot ? 'win' : 'lose'
}

function upgradeLabel(choice: number, t: (key: string) => string) {
  if (choice === 1) return t('Power')
  if (choice === 2) return t('Agility')
  return t('Multishot')
}

function matchResultLabel(result: string, t: (key: string) => string) {
  if (result === 'win') return t('Victory')
  if (result === 'lose') return t('Defeat')
  return t('Draw')
}

function matchResultClass(result: string) {
  if (result === 'win') return 'text-success-emphasis'
  if (result === 'lose') return 'text-destructive-emphasis'
  return 'text-muted-foreground'
}

function matchStatusLabel(status: string, t: (key: string) => string) {
  if (status === 'playing') return t('Duel in progress')
  if (status === 'cancelled') return t('Cancelled')
  return t('Awaiting opponent')
}

function reportError(
  error: unknown,
  fallback: string,
  t: (key: string) => string
) {
  const message = error instanceof Error && error.message ? error.message : ''
  toast.error(message ? t(message) : t(fallback))
}

export function PvpLobby(props: { visible?: boolean }) {
  const visible = props.visible ?? true
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const status = useQuery({
    ...pvpStatusQueryOptions,
    staleTime: 0,
    refetchInterval: (query) => {
      const match = query.state.data?.match
      if (match && match.status === 'playing') return false
      return 3000
    },
  })
  const session = useDuelSession(() => {
    void queryClient.invalidateQueries({ queryKey: ['pvp-status'] })
    void queryClient.invalidateQueries({ queryKey: ['pvp-matches'] })
    void queryClient.invalidateQueries({ queryKey: ['user'] })
  })
  const { install } = session
  const sessionMatch = session.match
  // The backend only reports a finished duel for a few minutes after it
  // ended, so a settled result is not reopened on every later visit.
  const view = status.data?.match ?? null
  const active = sessionMatch ?? view
  const [dismissed, setDismissed] = useState<string | null>(null)
  useEffect(() => {
    if (sessionMatch?.status === 'invited' && view?.id !== sessionMatch.id) {
      install(null)
      toast.error(t('PvP invite code has expired'))
      return
    }
    if (
      view &&
      sessionMatch?.id === view.id &&
      sessionMatch.status === 'finished' &&
      view.status !== 'finished'
    ) {
      return
    }
    if (!view || view.id === dismissed) return
    if (sessionMatch?.id === view.id && sessionMatch.status === view.status) {
      return
    }
    install(view)
  }, [view, sessionMatch?.id, sessionMatch?.status, dismissed, install, t])
  const afterInviteCancelled = () => {
    // Drop the stale invite from the cache first, otherwise the next render
    // would install it again and the refetch would report it as expired.
    queryClient.setQueryData<PvPStatus>(['pvp-status'], (current) =>
      current ? { ...current, match: null } : current
    )
    install(null)
    void queryClient.invalidateQueries({ queryKey: ['pvp-status'] })
    void queryClient.invalidateQueries({ queryKey: ['pvp-matches'] })
    void queryClient.invalidateQueries({ queryKey: ['user'] })
  }
  const leaveResult = () => {
    if (active) setDismissed(active.id)
    install(null)
    void queryClient.invalidateQueries({ queryKey: ['pvp-status'] })
  }
  const ownedMatch =
    sessionMatch &&
    sessionMatch.id !== dismissed &&
    (sessionMatch.status === 'playing' || sessionMatch.status === 'finished')
      ? sessionMatch
      : null

  if (status.isError && !status.data) {
    return (
      <div
        role='alert'
        className='border-destructive/30 bg-card mb-5 rounded-xl border p-5'
      >
        <p className='text-destructive-emphasis'>
          {t('Unable to load PvP status')}
        </p>
        <Button
          variant='outline'
          className='mt-3'
          onClick={() => void status.refetch()}
        >
          {t('Retry')}
        </Button>
      </div>
    )
  }
  if (!status.data) {
    return (
      <div className='bg-card rounded-xl border p-5'>
        <p className='text-muted-foreground text-sm'>{t('Loading...')}</p>
      </div>
    )
  }
  const disabled = !status.data.enabled
  const inDuel =
    !!ownedMatch || (active?.status === 'invited' && active.id !== dismissed)
  const waiting = !inDuel && !!status.data.queue
  // Turning PvP off only blocks new entries: a duel, invite or queue ticket
  // that already exists stays visible so it can finish or be cancelled.
  const showQueue = !inDuel && (!disabled || !!status.data.queue)
  const showFriendly = !inDuel && !waiting && !disabled
  return (
    <div className='flex min-w-0 flex-col gap-3 sm:gap-4'>
      {status.isError ? (
        <div
          role='alert'
          className='border-warning/30 bg-card flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm'
        >
          <p className='text-warning-emphasis'>
            {t('Unable to refresh PvP status. Showing the last known data.')}
          </p>
          <Button
            variant='outline'
            size='sm'
            onClick={() => void status.refetch()}
          >
            {t('Retry')}
          </Button>
        </div>
      ) : null}
      {disabled && !inDuel ? (
        <div className='bg-card rounded-xl border p-5'>
          <p className='text-sm'>{t('PvP duels are currently disabled')}</p>
        </div>
      ) : null}
      {ownedMatch ? (
        <DuelStage
          match={ownedMatch}
          session={session}
          visible={visible}
          onExit={leaveResult}
        />
      ) : null}
      {!ownedMatch &&
      active?.status === 'invited' &&
      active.id !== dismissed ? (
        <InvitePanel match={active} onCancelled={afterInviteCancelled} />
      ) : null}
      {!ownedMatch &&
      active?.status === 'finished' &&
      active.id !== dismissed ? (
        <ResultBanner match={active} onBack={leaveResult} />
      ) : null}
      {showQueue || showFriendly ? (
        <div
          className={cn(
            'grid min-w-0 gap-3 sm:gap-4',
            showQueue &&
              showFriendly &&
              'lg:grid-cols-[minmax(0,3fr)_minmax(0,4fr)]'
          )}
        >
          {showQueue ? (
            <QueuePanel
              queue={status.data.queue}
              bounds={status.data}
              disabled={disabled}
            />
          ) : null}
          {showFriendly ? <FriendlyPanel bounds={status.data} /> : null}
        </div>
      ) : null}
      <HistoryPanel />
    </div>
  )
}

function DuelStage({
  match,
  session,
  visible,
  onExit,
}: {
  match: PvPMatchView
  session: ReturnType<typeof useDuelSession>
  visible: boolean
  onExit: () => void
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const [confirmQuit, setConfirmQuit] = useState(false)
  const { display, input, connection } = session
  const mySlot = match.you.slot
  const me = display.players[mySlot - 1]
  const opponent = display.players[mySlot === 1 ? 1 : 0]
  const seconds = Math.max(0, Math.ceil((DUEL_DURATION - display.tick) / 10))
  const upgradeReady =
    !display.finished &&
    me.upgrades < Math.min(3, Math.floor(display.tick / 200))
  const [stick, setStick] = useState({ x: 0, y: 0 })
  const finished = match.status === 'finished'
  const result = duelResult(match.winner_slot, mySlot)
  // A finished view carries the settled numbers; the local mirror may be a
  // fresh duel (reopened result) or a slightly different prediction.
  const myScore = finished ? match.you.score : me.score
  const opponentScore = finished ? match.opponent.score : opponent.score
  const myHp = finished ? match.you.hp : me.hp
  const opponentHp = finished ? match.opponent.hp : opponent.hp
  const secondsLeft = finished ? 0 : seconds
  function moveStick(e: React.PointerEvent<HTMLDivElement>) {
    if (finished || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const rect = e.currentTarget.getBoundingClientRect()
    const dx = e.clientX - rect.left - rect.width / 2
    const dy = e.clientY - rect.top - rect.height / 2
    const length = Math.hypot(dx, dy)
    const factor = Math.min(1, 34 / Math.max(1, length))
    setStick({ x: dx * factor, y: dy * factor })
    input.current.direction =
      length < 10
        ? 0
        : ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 10) % 8) + 1
  }
  return (
    <section
      className='game-stage bg-card isolate flex min-w-0 flex-col gap-2.5 rounded-xl border p-2.5 sm:gap-3 sm:p-3.5'
      aria-label={t('PvP duel')}
    >
      <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5'>
        <div className='flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs'>
          <StatusBadge
            variant={finished ? 'neutral' : 'success'}
            showDot
            copyable={false}
            className={cn(
              'h-auto px-2 py-0.5 leading-normal wrap-anywhere whitespace-normal',
              !finished && 'text-success-emphasis'
            )}
          >
            {finished ? t('Duel finished') : t('Duel in progress')}
          </StatusBadge>
          <span className='text-muted-foreground min-w-0 [overflow-wrap:anywhere]'>
            {opponentLabel(match, t)}
          </span>
        </div>
        <span className='text-muted-foreground text-xs tabular-nums'>
          {t('Winner takes all')}: {formatQuota(match.stake * 2)}
        </span>
      </div>
      <dl className='divide-border grid grid-cols-3 divide-x overflow-hidden rounded-lg border'>
        <ArenaStat
          label={t('Your score')}
          detail={
            <>
              <p className='text-muted-foreground mb-1 text-xs leading-snug [overflow-wrap:anywhere] tabular-nums'>
                {t('Your HP')}: {myHp}/{me.max_hp}
              </p>
              <ArenaHealthBar
                label={t('Your HP')}
                value={myHp}
                max={me.max_hp}
              />
            </>
          }
        >
          {formatNumber(myScore, locale)}
        </ArenaStat>
        <ArenaStat label={t('Time remaining')} className='[&>dd]:text-primary'>
          {Math.floor(secondsLeft / 60)}:
          {String(secondsLeft % 60).padStart(2, '0')}
        </ArenaStat>
        <ArenaStat
          label={t('Opponent score')}
          detail={
            <>
              <p className='text-muted-foreground mb-1 text-xs leading-snug [overflow-wrap:anywhere] tabular-nums'>
                {t('Opponent HP')}: {opponentHp}/{opponent.max_hp}
              </p>
              <ArenaHealthBar
                label={t('Opponent HP')}
                value={opponentHp}
                max={opponent.max_hp}
                className='[&_[data-slot=progress-indicator]]:bg-destructive'
              />
            </>
          }
        >
          {formatNumber(opponentScore, locale)}
        </ArenaStat>
      </dl>
      <div className='text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 px-1 text-xs tabular-nums sm:gap-x-4'>
        <span>{t('Damage {{value}}', { value: me.power })}</span>
        <span>{t('Targets {{count}}', { count: 1 + me.extra_targets })}</span>
      </div>
      <div className='game-playfield min-w-0'>
        <ArenaFrame>
          <DuelArena
            state={session.state}
            mySlot={mySlot}
            active={visible}
            input={input}
          />
          {session.countdown > 0 && !finished ? (
            <div
              role='status'
              className='bg-background/50 relative grid place-items-center p-2.5 sm:p-4'
            >
              <p className='bg-card rounded-xl border px-4 py-3 text-center text-base font-semibold tabular-nums sm:text-lg'>
                {t('Get ready. The duel starts in {{seconds}}s', {
                  seconds: session.countdown,
                })}
              </p>
            </div>
          ) : null}
          {upgradeReady && !finished ? (
            <div className='bg-card relative m-1.5 self-start rounded-lg border p-2 shadow-sm sm:m-2.5 sm:w-56 sm:justify-self-end sm:p-3'>
              <p className='text-xs font-semibold'>
                {t('Choose your upgrade')}
              </p>
              <div className='mt-1.5 grid grid-cols-3 gap-1 sm:grid-cols-1'>
                {[1, 2, 3].map((choice) => (
                  <Button
                    key={choice}
                    variant='outline'
                    size='sm'
                    className='h-auto min-h-8 min-w-0 px-1.5 py-1 [overflow-wrap:anywhere] whitespace-normal sm:justify-start sm:px-2.5'
                    onClick={() => {
                      input.current.upgrade = choice
                    }}
                  >
                    {choice}. {upgradeLabel(choice, t)}
                  </Button>
                ))}
              </div>
              <p className='text-muted-foreground mt-1.5 text-xs'>
                {t('Combat keeps running while you choose.')}
              </p>
            </div>
          ) : null}
          {finished ? (
            <div className='bg-background/50 relative grid min-w-0 place-items-center p-2.5 sm:p-4'>
              <div className='bg-card w-full max-w-sm rounded-xl border p-3 text-center sm:p-5'>
                <Trophy
                  className={cn(
                    'mx-auto mb-2 size-6 stroke-[1.5] sm:size-7',
                    matchResultClass(result)
                  )}
                />
                <h3 className='text-base font-semibold tracking-tight sm:text-xl'>
                  {matchResultLabel(result, t)}
                </h3>
                <p className='mt-1.5 text-sm tabular-nums'>
                  {t('Quota change')}: {formatQuota(match.you_delta_quota ?? 0)}
                </p>
                <Button
                  className='mt-3 h-auto min-h-11 w-full py-1.5 whitespace-normal sm:mt-4'
                  onClick={onExit}
                >
                  {t('Back to lobby')}
                </Button>
              </div>
            </div>
          ) : null}
        </ArenaFrame>
        {!finished ? (
          <div className='game-touch-controls bg-card mt-2 items-center justify-between gap-2 rounded-xl border px-3 py-1.5 shadow-sm'>
            <div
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
                disabled={display.tick < me.dash_ready}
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
                {display.tick < me.dash_ready
                  ? `${((me.dash_ready - display.tick) / 10).toFixed(1)}s`
                  : t('Ready')}
              </p>
            </div>
          </div>
        ) : null}
      </div>
      <div
        aria-live='polite'
        className='text-muted-foreground flex min-h-8 flex-wrap items-center justify-between gap-2 px-1 text-xs'
      >
        <span>
          {connection === 'reconnecting'
            ? t('Reconnecting. The duel clock keeps running.')
            : t('Every move is verified by the server.')}
        </span>
        {!finished ? (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => setConfirmQuit(true)}
          >
            {t('Resign')}
          </Button>
        ) : null}
      </div>
      <ConfirmDialog
        open={confirmQuit}
        onOpenChange={(open) => {
          if (!open) setConfirmQuit(false)
        }}
        title={t('Resign this duel?')}
        desc={t(
          'Resigning forfeits the duel and your stake goes to the opponent.'
        )}
        confirmText={t('Resign')}
        destructive
        handleConfirm={() => {
          setConfirmQuit(false)
          void session.quit()
        }}
      />
    </section>
  )
}

function InvitePanel({
  match,
  onCancelled,
}: {
  match: PvPMatchView
  onCancelled: () => void
}) {
  const { t } = useTranslation()
  const code = match.invite_code ?? ''
  const cancel = useMutation({
    mutationFn: async () => {
      const response = await api.delete<{
        success: boolean
        message?: string
      }>('/api/user/game/pvp/friendly', {
        skipErrorHandler: true,
        skipBusinessError: true,
      })
      if (!response.data.success) {
        throw new Error(
          response.data.message || 'Unable to cancel the friendly duel'
        )
      }
    },
    onSuccess: () => {
      toast.success(t('Invite cancelled'))
      onCancelled()
    },
    onError: (error: Error) =>
      reportError(error, 'Unable to cancel the friendly duel', t),
  })
  return (
    <section
      className='bg-card rounded-xl border p-5'
      aria-label={t('Friendly duel invite')}
    >
      <div className='flex items-center justify-between text-sm font-medium'>
        <span className='text-warning-emphasis'>
          {t('Waiting for your friend')}
        </span>
        <Users className='text-muted-foreground size-4' />
      </div>
      <p className='text-card-foreground mt-2 text-sm leading-relaxed'>
        {t(
          'Share this code. The duel starts as soon as your friend joins. Unclaimed invites are refunded after 10 minutes.'
        )}
      </p>
      <div className='mt-4 flex items-center gap-2'>
        <span className='font-mono text-2xl tracking-widest'>{code}</span>
        <CopyButton
          value={code}
          variant='outline'
          tooltip={t('Copy invite code')}
        />
      </div>
      <Button
        variant='outline'
        size='sm'
        className='mt-4'
        disabled={cancel.isPending}
        onClick={() => cancel.mutate()}
      >
        {t('Cancel invite')}
      </Button>
    </section>
  )
}

function ResultBanner({
  match,
  onBack,
}: {
  match: PvPMatchView
  onBack: () => void
}) {
  const { t } = useTranslation()
  const result = duelResult(match.winner_slot, match.you.slot)
  return (
    <section className='bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border p-5'>
      <div className='flex items-center gap-3'>
        {result === 'draw' ? (
          <Timer className='text-muted-foreground size-5 stroke-[1.5]' />
        ) : (
          <Trophy
            className={cn('size-5 stroke-[1.5]', matchResultClass(result))}
          />
        )}
        <div>
          <p className='text-sm font-semibold'>
            {matchResultLabel(result, t)} · {opponentLabel(match, t)}
          </p>
          <p className='text-muted-foreground mt-1 text-xs'>
            {t('Quota change')}: {formatQuota(match.you_delta_quota ?? 0)}
          </p>
        </div>
      </div>
      <Button variant='outline' onClick={onBack}>
        {t('Back to lobby')}
      </Button>
    </section>
  )
}

function stakeTiers(min: number, max: number) {
  const tiers = [1, 2, 5, 10].map((factor) => min * factor)
  tiers.push(max)
  return [...new Set(tiers.filter((tier) => tier >= min && tier <= max))].sort(
    (a, b) => a - b
  )
}

function QueuePanel({
  queue,
  bounds,
  disabled,
}: {
  queue: { waiting: boolean; waited_ms: number; stake: number } | null
  bounds: { min_stake: number; max_stake: number }
  disabled: boolean
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [stake, setStake] = useState(bounds.min_stake)
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['pvp-status'] })
  }
  const join = useMutation({
    mutationFn: () => joinPvPQueue(stake),
    onSuccess: (data) => {
      refresh()
      if (data.match) toast.success(t('Opponent found. The duel starts now.'))
    },
    onError: (error: Error) =>
      reportError(error, 'Unable to join the PvP queue', t),
  })
  const leave = useMutation({
    mutationFn: leavePvPQueue,
    onSuccess: refresh,
    onError: (error: Error) =>
      reportError(error, 'Unable to leave the PvP queue', t),
  })
  const tiers = stakeTiers(bounds.min_stake, bounds.max_stake)
  const waited = queue ? Math.floor(queue.waited_ms / 1000) : 0
  return (
    <section
      className='bg-card min-w-0 rounded-2xl border p-4 sm:p-5'
      aria-label={t('Ranked matchmaking')}
    >
      <div className='flex items-center gap-2.5'>
        <IconBadge>
          <Swords />
        </IconBadge>
        <h3 className='text-lg font-semibold tracking-tight wrap-anywhere'>
          {t('Ranked matchmaking')}
        </h3>
      </div>
      {queue?.waiting ? (
        <>
          <p className='text-warning-emphasis mt-4 text-sm'>
            {t('Searching for an opponent… {{seconds}}s', { seconds: waited })}
          </p>
          <p className='text-muted-foreground mt-1 text-xs'>
            {t('The balance range widens every 15 seconds. Stake: {{stake}}.', {
              stake: formatQuota(queue.stake),
            })}
          </p>
          <Button
            variant='outline'
            className='mt-4'
            disabled={leave.isPending}
            onClick={() => leave.mutate()}
          >
            {t('Cancel matchmaking')}
          </Button>
        </>
      ) : (
        <>
          <p className='text-card-foreground mt-2 text-sm leading-relaxed'>
            {t(
              'Both players stake the same amount; the winner takes the pot. Opponents are matched by token balance.'
            )}
          </p>
          <div
            role='group'
            aria-label={t('Stake amount')}
            className='border-border mt-4 flex flex-wrap gap-1.5 border-y py-3'
          >
            {tiers.map((tier) => (
              <Button
                key={tier}
                variant='outline'
                size='sm'
                className='aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:hover:bg-primary/15 min-h-9 aria-pressed:font-semibold'
                aria-pressed={tier === stake}
                onClick={() => setStake(tier)}
              >
                {formatQuota(tier)}
              </Button>
            ))}
          </div>
          <p className='text-muted-foreground mt-3 text-xs'>
            {t('Winner takes all')}: {formatQuota(stake * 2)}
          </p>
          <Button
            className='mt-3 h-auto min-h-11 max-w-full whitespace-normal'
            disabled={disabled || join.isPending}
            onClick={() => join.mutate()}
          >
            {t('Find an opponent')}
          </Button>
        </>
      )}
    </section>
  )
}

function FriendlyPanel({
  bounds,
}: {
  bounds: { min_stake: number; max_stake: number }
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState(() =>
    String(quotaUnitsToDollars(bounds.min_stake))
  )
  const [code, setCode] = useState('')
  const stake = parseQuotaFromDollars(Number(amount))
  const valid =
    Number.isFinite(Number(amount)) &&
    stake >= bounds.min_stake &&
    stake <= bounds.max_stake
  const create = useMutation({
    mutationFn: () => createPvPFriendly(stake),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['pvp-status'] })
    },
    onError: (error: Error) =>
      reportError(error, 'Unable to create a friendly duel', t),
  })
  const join = useMutation({
    // Invite codes are lower-case hex; match them however they were typed.
    mutationFn: () => joinPvPFriendly(code.trim().toLowerCase()),
    onSuccess: () => {
      setCode('')
      void queryClient.invalidateQueries({ queryKey: ['pvp-status'] })
    },
    onError: (error: Error) =>
      reportError(error, 'Unable to join the friendly duel', t),
  })
  return (
    <section
      className='bg-card min-w-0 rounded-2xl border p-4 sm:p-5'
      aria-label={t('Friendly duel')}
    >
      <div className='flex items-center gap-2.5'>
        <IconBadge tone='neutral'>
          <Users />
        </IconBadge>
        <h3 className='text-lg font-semibold tracking-tight wrap-anywhere'>
          {t('Friendly duel')}
        </h3>
      </div>
      <p className='text-card-foreground mt-2 text-sm leading-relaxed'>
        {t(
          'Play a friend with a custom stake. The stake cannot exceed either player’s balance.'
        )}
      </p>
      <div className='border-border mt-4 grid gap-3 border-t pt-3 sm:grid-cols-2'>
        <div className='flex min-w-0 flex-col gap-2'>
          <label
            htmlFor='pvp-friendly-stake'
            className='text-muted-foreground text-xs'
          >
            {t('Stake amount')} ({formatQuota(bounds.min_stake)} –{' '}
            {formatQuota(bounds.max_stake)})
          </label>
          <Input
            id='pvp-friendly-stake'
            type='number'
            min={0}
            step={getEditableQuotaStep()}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className='min-h-10 text-base'
          />
          <Button
            variant='outline'
            className='mt-auto h-auto min-h-10 max-w-full self-start whitespace-normal'
            disabled={!valid || create.isPending}
            onClick={() => create.mutate()}
          >
            {t('Create duel room')}
          </Button>
        </div>
        <div className='border-border flex min-w-0 flex-col gap-2 border-t pt-3 sm:border-s sm:border-t-0 sm:ps-3 sm:pt-0'>
          <label
            htmlFor='pvp-friendly-code'
            className='text-muted-foreground text-xs'
          >
            {t('Invite code')}
          </label>
          <Input
            id='pvp-friendly-code'
            value={code}
            maxLength={16}
            autoCapitalize='off'
            autoCorrect='off'
            spellCheck={false}
            placeholder='a1b2c3d4'
            onChange={(e) => setCode(e.target.value)}
            className='min-h-10 text-base'
          />
          <Button
            variant='outline'
            className='mt-auto h-auto min-h-10 max-w-full self-start whitespace-normal'
            disabled={code.trim().length < 4 || join.isPending}
            onClick={() => join.mutate()}
          >
            {t('Join duel')}
          </Button>
        </div>
      </div>
    </section>
  )
}

function HistoryPanel() {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const [page, setPage] = useState(1)
  const [replayId, setReplayId] = useState<string | null>(null)
  const matches = useQuery({
    queryKey: ['pvp-matches', page],
    queryFn: ({ signal }) => listPvPMatches(page, 10, signal),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    meta: { errorToast: false },
  })
  const items = matches.data?.items ?? []
  const total = matches.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / 10))
  function matchList() {
    if (matches.isError) {
      return (
        <p className='text-destructive-emphasis mt-4 text-sm' role='alert'>
          {t('Unable to load PvP matches')}
        </p>
      )
    }
    if (matches.isPending) {
      return (
        <p className='text-muted-foreground mt-4 text-sm'>{t('Loading...')}</p>
      )
    }
    if (items.length === 0) {
      return (
        <p className='text-muted-foreground mt-4 text-sm'>
          {t('No duels yet. Your finished matches appear here with replays.')}
        </p>
      )
    }
    return (
      <ul className='mt-4 divide-y'>
        {items.map((item) => (
          <li
            key={item.id}
            className='flex flex-wrap items-center justify-between gap-2 py-3'
          >
            <div className='min-w-0 flex-[1_1_11rem]'>
              <p className='text-sm font-medium wrap-anywhere'>
                {playerName(item.opponent_name, t) || '—'}
                <span className='text-muted-foreground ml-2 text-xs font-normal'>
                  {item.mode === 'friendly' ? t('Friendly') : t('Ranked')}
                </span>
              </p>
              <p className='text-muted-foreground mt-0.5 font-mono text-xs'>
                {formatNumber(item.my_score, locale)} :{' '}
                {formatNumber(item.opponent_score, locale)} ·{' '}
                {formatQuota(item.stake)}
              </p>
            </div>
            <div className='flex items-center gap-2'>
              {item.status === 'finished' ? (
                <span
                  className={`text-xs font-medium ${matchResultClass(item.result)}`}
                >
                  {matchResultLabel(item.result, t)}
                </span>
              ) : (
                <span className='text-muted-foreground text-xs'>
                  {matchStatusLabel(item.status, t)}
                </span>
              )}
              {item.status === 'finished' ? (
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setReplayId(item.id)}
                >
                  {t('Replay')}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <section
      className='border-border min-w-0 rounded-none border-t px-1 pt-4 sm:px-2'
      aria-label={t('PvP match history')}
    >
      <div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
        <h3 className='text-base font-semibold'>{t('PvP match history')}</h3>
        <span className='text-muted-foreground text-xs font-normal'>
          {formatNumber(total, locale)} {t('duels')}
        </span>
      </div>
      {replayId ? (
        <div className='mt-4'>
          <DuelReplay matchId={replayId} onClose={() => setReplayId(null)} />
        </div>
      ) : null}
      {matchList()}
      {pages > 1 ? (
        <div className='mt-4 flex flex-wrap items-center justify-end gap-2'>
          <Button
            variant='outline'
            size='sm'
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            {t('Previous')}
          </Button>
          <span className='text-muted-foreground font-mono text-xs'>
            {page} / {pages}
          </span>
          <Button
            variant='outline'
            size='sm'
            disabled={page >= pages}
            onClick={() => setPage((value) => Math.min(pages, value + 1))}
          >
            {t('Next')}
          </Button>
        </div>
      ) : null}
    </section>
  )
}
