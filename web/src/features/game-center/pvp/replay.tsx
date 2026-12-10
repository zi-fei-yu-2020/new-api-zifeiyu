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
import { useQuery } from '@tanstack/react-query'
import { Pause, Play, X } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { formatQuota } from '@/lib/format'
import { useAuthStore } from '@/stores/auth-store'

import { ArenaFrame, ArenaStat } from '../arena-panel'
import { getPvPReplay } from './api'
import { DuelArena } from './duel-arena'
import {
  createDuelReplayCursor,
  DUEL_DURATION,
  DUEL_TICK_MS,
  newDuel,
  replayDuelTo,
  type DuelState,
} from './duel-engine'

const SPEEDS = [0.5, 1, 2, 4]

type Props = { matchId: string; onClose: () => void }

// The replay viewer rebuilds the duel from the recorded batches with the same
// deterministic engine, replaying them in the server's arrival order so the
// rebuilt outcome matches the settled result. A replay cursor advances ordinary
// forward playback incrementally and falls back to full replay for scrubbing.
export function DuelReplay({ matchId, onClose }: Props) {
  const { t } = useTranslation()
  const positionLabelId = useId()
  const replay = useQuery({
    queryKey: ['pvp-replay', matchId],
    queryFn: ({ signal }) => getPvPReplay(matchId, signal),
    meta: { errorToast: false },
  })
  const userId = useAuthStore((state) => state.auth.user?.id)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [tick, setTick] = useState(0)
  const state = useRef<DuelState>(newDuel(0))
  const cursor = useMemo(
    () =>
      replay.data
        ? createDuelReplayCursor(
            replay.data.seed,
            replay.data.started_at,
            replay.data.inputs,
            replay.data.version
          )
        : null,
    [replay.data]
  )

  // A KO ends the duel before DUEL_DURATION. The slider and playback stop at
  // that settled tick, so the thumb is never dragged to a position the replay
  // cannot reach and then snapped back.
  const endTick = useMemo(
    () =>
      replay.data
        ? replayDuelTo(
            replay.data.seed,
            replay.data.started_at,
            replay.data.inputs,
            DUEL_DURATION,
            replay.data.version
          ).tick
        : DUEL_DURATION,
    [replay.data]
  )

  const seek = useCallback(
    (target: number) => {
      if (!cursor) return
      const next = cursor(Math.max(0, Math.min(target, endTick)))
      state.current = next
      setTick(next.tick)
    },
    [cursor, endTick]
  )

  useEffect(() => {
    if (cursor) seek(0)
  }, [cursor, seek])

  useEffect(() => {
    if (!playing || !replay.data) return
    const timer = window.setInterval(() => {
      const current = state.current
      if (current.finished || current.tick >= endTick) {
        setPlaying(false)
        return
      }
      seek(current.tick + 1)
    }, DUEL_TICK_MS / speed)
    return () => clearInterval(timer)
  }, [playing, speed, replay.data, seek, endTick])

  const togglePlaying = () => {
    if (playing) {
      setPlaying(false)
      return
    }
    // Playing from the final frame starts the replay over.
    if (state.current.finished || tick >= endTick) seek(0)
    setPlaying(true)
  }

  if (replay.isError) {
    return (
      <div role='alert' className='bg-card rounded-xl border p-5'>
        <p>{t('Unable to load the PvP replay')}</p>
        <Button variant='outline' className='mt-3' onClick={onClose}>
          {t('Back')}
        </Button>
      </div>
    )
  }
  if (!replay.data) {
    return (
      <div className='bg-card rounded-xl border p-5'>
        <p className='text-muted-foreground text-sm'>{t('Loading...')}</p>
      </div>
    )
  }
  const mySlot =
    replay.data.players.find((p) => p.user_id === userId)?.slot ?? 1
  const world = state.current
  const you = world.players[mySlot - 1]
  const opponent = world.players[mySlot === 1 ? 1 : 0]
  // The canvas always draws slot 1 in blue and slot 2 in red.
  const bluePlayer = replay.data.players[0]
  const redPlayer = replay.data.players[1]
  const playerName = (name: string | undefined) =>
    name === 'Deleted account' ? t('Deleted account') : (name ?? '—')
  const seconds = Math.ceil((DUEL_DURATION - tick) / 10)
  return (
    <section
      className='bg-card @container/replay flex min-w-0 flex-col gap-2.5 rounded-xl border p-2.5 sm:gap-3 sm:p-3.5'
      aria-label={t('PvP duel replay')}
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm [overflow-wrap:anywhere]'>
          <span className='font-medium'>
            {t('{{name}} (blue)', { name: playerName(bluePlayer?.name) })}
          </span>
          <span className='text-muted-foreground'>
            {t('vs {{name}} (red)', { name: playerName(redPlayer?.name) })}
          </span>
        </div>
        <div className='flex min-w-0 flex-wrap items-center gap-2 text-xs sm:text-sm'>
          <span className='text-muted-foreground'>
            {t('Winner takes all')}: {formatQuota(replay.data.stake * 2)}
          </span>
          <Button
            variant='ghost'
            size='icon'
            aria-label={t('Close')}
            onClick={onClose}
          >
            <X className='size-4' />
          </Button>
        </div>
      </div>
      <dl className='divide-border grid grid-cols-3 divide-x overflow-hidden rounded-lg border'>
        <ArenaStat label={t('Your score')}>{you?.score ?? 0}</ArenaStat>
        <ArenaStat label={t('Time remaining')} className='[&>dd]:text-primary'>
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
        </ArenaStat>
        <ArenaStat label={t('Opponent score')}>
          {opponent?.score ?? 0}
        </ArenaStat>
      </dl>
      <ArenaFrame>
        <DuelArena state={state} mySlot={mySlot} active />
      </ArenaFrame>
      <div className='border-border grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t px-1 pt-2.5 @xl/replay:grid-cols-[auto_minmax(0,1fr)_auto]'>
        <div className='col-span-full flex min-w-0 flex-wrap items-center gap-2 @xl/replay:col-span-1'>
          <Button
            size='icon'
            className='size-9'
            aria-label={playing ? t('Pause') : t('Play')}
            onClick={togglePlaying}
          >
            {playing ? (
              <Pause className='size-4' />
            ) : (
              <Play className='size-4' />
            )}
          </Button>
          <div
            className='flex min-w-0 flex-wrap gap-1'
            role='group'
            aria-label={t('Playback speed')}
          >
            {SPEEDS.map((option) => (
              <Button
                key={option}
                variant={option === speed ? 'secondary' : 'ghost'}
                size='sm'
                className='min-h-9 tabular-nums'
                aria-pressed={option === speed}
                onClick={() => setSpeed(option)}
              >
                {option}×
              </Button>
            ))}
          </div>
        </div>
        <div className='min-w-0'>
          <span id={positionLabelId} className='sr-only'>
            {t('Replay position')}
          </span>
          <Slider
            className='py-3'
            aria-labelledby={positionLabelId}
            value={[tick]}
            onValueChange={(value) =>
              seek(Array.isArray(value) ? value[0] : value)
            }
            min={0}
            max={Math.max(endTick, 1)}
          />
        </div>
        <span className='text-muted-foreground text-xs tabular-nums'>
          {(tick / 10).toFixed(1)}s / {DUEL_DURATION / 10}s
        </span>
      </div>
    </section>
  )
}
