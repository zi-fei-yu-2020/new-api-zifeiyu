import { act, cleanup, renderHook } from '@testing-library/react'
import { AxiosError } from 'axios'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import * as gameApi from './api'
import type { GameRun, GameStatus } from './api'
import { gameCursor, MAX_INPUT_BATCH, newGame, step, TICK_MS } from './engine'
import { useGameSession } from './use-game-session'

function playableRun(): GameRun {
  const state = newGame(42)
  state.hp = 10000
  state.max_hp = 10000
  return {
    id: 'same-daily-run',
    day: '2026-10-20',
    week: '2026-10-19',
    started_at: Date.now(),
    finished_at: 0,
    status: 'running',
    score: 0,
    quota_awarded: 0,
    reward_version: 2,
    first_token_quota: 2500000,
    subsequent_token_quota: 250000,
    state,
    server_time: Date.now(),
  }
}

function checkpoint(run: GameRun, inputs: number[]): GameRun {
  const next = structuredClone(run)
  for (const value of inputs) step(next.state, value)
  next.server_time = Date.now()
  return next
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-10-20T04:00:00Z'))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it.each([
  { scenario: 'a slow ACK', timesOut: false, firstCommits: true },
  { scenario: 'a timeout before commit', timesOut: true, firstCommits: false },
  { scenario: 'a timeout after commit', timesOut: true, firstCommits: true },
])(
  'preserves the ordered input stream through $scenario',
  async ({ timesOut, firstCommits }) => {
    const initial = playableRun()
    const finished = vi.fn()
    const { result } = renderHook(() => useGameSession(finished))
    const sendInterval = 2_000
    const firstResponseDelay = timesOut ? 10_000 : 8_000
    const ticksPerSend = sendInterval / TICK_MS
    const beforeDash = [
      ...Array<number>(19).fill(3),
      ...Array<number>(firstResponseDelay / TICK_MS + ticksPerSend).fill(5),
    ]
    const played = [
      ...beforeDash,
      7 | 16,
      ...Array<number>(ticksPerSend - 1).fill(7),
    ]
    const expectedState = (cursor: number) =>
      checkpoint(initial, played.slice(0, cursor)).state
    const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

    // A dispatch can run before the simulation callback at the same deadline.
    // Compare each packet with the exact input prefix available when it was sent.
    const dispatchedThrough: number[] = []
    let committed = initial
    let deliverResponse!: () => void
    const send = vi
      .spyOn(gameApi, 'sendInputs')
      .mockImplementation(async (_id, from, inputs) => {
        const attempt = dispatchedThrough.push(
          gameCursor(result.current.state.current)
        )
        const cursor = gameCursor(committed.state)
        // AdvanceGame skips the committed prefix and leaves gaps untouched.
        if (from <= cursor && (attempt > 1 || firstCommits)) {
          committed = checkpoint(committed, inputs.slice(cursor - from))
        }
        const ack = committed
        if (attempt > 2) return ack

        return new Promise<GameRun>((resolve, reject) => {
          deliverResponse = () => {
            if (attempt === 1 && timesOut) {
              reject(new AxiosError('timeout', AxiosError.ECONNABORTED))
            } else {
              resolve(ack)
            }
          }
        })
      })

    act(() => result.current.install(initial))
    result.current.input.current.direction = 3
    await advance(sendInterval)
    result.current.input.current.direction = 5
    await advance(firstResponseDelay)
    expect(send).toHaveBeenCalledTimes(1)
    expect(result.current.connection).toBe('reconnecting')
    expect(result.current.run?.state).toEqual(initial.state)
    const beforeFirstResponse = expectedState(beforeDash.length - ticksPerSend)
    expect(result.current.display).toEqual(beforeFirstResponse)

    await act(async () => deliverResponse())
    const [firstCursor] = dispatchedThrough
    const firstAckCursor = timesOut ? 0 : firstCursor
    expect(result.current.run?.state).toEqual(expectedState(firstAckCursor))
    expect(result.current.display).toEqual(beforeFirstResponse)

    await advance(sendInterval)
    expect(send).toHaveBeenCalledTimes(2)
    result.current.input.current.direction = 7
    result.current.input.current.dash = true
    await advance(TICK_MS)
    const withDash = expectedState(beforeDash.length + 1)
    expect(result.current.display).toEqual(withDash)
    await act(async () => deliverResponse())
    const [, secondCursor] = dispatchedThrough
    expect(result.current.run?.state).toEqual(expectedState(secondCursor))
    expect(result.current.display).toEqual(withDash)

    await advance(sendInterval - TICK_MS)
    const [, , thirdCursor] = dispatchedThrough
    const packet = (from: number, through: number) => [
      initial.id,
      from,
      played.slice(from, through),
      false,
      expect.any(AbortSignal),
    ]
    expect(send.mock.calls).toEqual([
      packet(0, firstCursor),
      packet(firstAckCursor, secondCursor),
      packet(secondCursor, thirdCursor),
    ])
    expect(result.current.run?.state).toEqual(expectedState(thirdCursor))
    expect(result.current.display).toEqual(expectedState(played.length))
    expect(result.current.connection).toBe('online')
    expect(finished).not.toHaveBeenCalled()
  }
)

it('ignores a late response after the same run is reinstalled and aborts the old request', async () => {
  let resolve!: (run: GameRun) => void
  const delayed = new Promise<GameRun>((done) => {
    resolve = done
  })
  const send = vi.spyOn(gameApi, 'sendInputs').mockReturnValue(delayed)
  const initial = playableRun()
  const finished = vi.fn()
  const { result } = renderHook(() => useGameSession(finished))
  act(() => result.current.install(initial))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2000)
  })
  const restored = checkpoint(initial, Array<number>(30).fill(3))
  act(() => {
    result.current.input.current.direction = 3
  })
  act(() => result.current.install(restored))
  expect(result.current.input.current.direction).toBe(3)
  expect(send.mock.calls[0][4]?.aborted).toBe(true)
  await act(async () => {
    resolve({ ...initial, status: 'defeated' })
    await delayed
  })
  expect(result.current.run?.status).toBe('running')
  expect(gameCursor(result.current.state.current)).toBe(30)
  expect(finished).not.toHaveBeenCalled()
})

it('keeps the game clock monotonic when the system clock jumps forward', async () => {
  vi.spyOn(gameApi, 'sendInputs').mockReturnValue(new Promise(() => {}))
  const { result } = renderHook(() => useGameSession(vi.fn()))
  act(() => result.current.install(playableRun()))
  vi.setSystemTime(new Date('2026-10-20T05:00:00Z'))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000)
  })
  expect(gameCursor(result.current.state.current)).toBe(9)
})

it('flushes buffered inputs immediately when the network returns instead of waiting for an old timeout', async () => {
  const initial = playableRun()
  const send = vi
    .spyOn(gameApi, 'sendInputs')
    .mockReturnValueOnce(new Promise(() => {}))
    .mockImplementation(async (_id, _from, inputs) =>
      checkpoint(initial, inputs)
    )
  const { result } = renderHook(() => useGameSession(vi.fn()))
  act(() => {
    result.current.install(initial)
    result.current.input.current.direction = 3
  })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(8000)
  })
  await act(async () => {
    window.dispatchEvent(new Event('online'))
  })
  expect(send.mock.calls[0][4]?.aborted).toBe(true)
  expect(send).toHaveBeenCalledTimes(2)
  expect(send.mock.calls[1][1]).toBe(0)
  expect(send.mock.calls[1][2]).toHaveLength(79)
  expect(gameCursor(result.current.display)).toBe(79)
  expect(result.current.connection).toBe('online')
})

it('bounds offline input storage and visibly reports reconnection', async () => {
  const send = vi
    .spyOn(gameApi, 'sendInputs')
    .mockReturnValue(new Promise(() => {}))
  const { result } = renderHook(() => useGameSession(vi.fn()))
  act(() => result.current.install(playableRun()))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(35000)
  })
  expect(gameCursor(result.current.state.current)).toBe(MAX_INPUT_BATCH)
  expect(result.current.connection).toBe('reconnecting')
  expect(send).toHaveBeenCalledTimes(1)
})

it('submits unsent inputs before quitting and reports completion once', async () => {
  const initial = playableRun()
  const send = vi
    .spyOn(gameApi, 'sendInputs')
    .mockImplementation(async (_id, _from, inputs, quit) => ({
      ...checkpoint(initial, inputs),
      status: quit ? 'abandoned' : 'running',
    }))
  const finished = vi.fn()
  const { result } = renderHook(() => useGameSession(finished))
  act(() => {
    result.current.install(initial)
    result.current.input.current.direction = 3
  })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(900)
  })
  await act(async () => {
    await result.current.quit()
    await result.current.quit()
  })
  expect(send.mock.calls[0][2]).toHaveLength(8)
  expect(send.mock.calls[0][3]).toBe(true)
  expect(finished).toHaveBeenCalledTimes(1)
})

it('flushes recorded inputs before recovering the clock after returning to the tab', async () => {
  const initial = playableRun()
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  const send = vi
    .spyOn(gameApi, 'sendInputs')
    .mockImplementation(async (_id, _from, inputs) =>
      checkpoint(initial, inputs)
    )
  const refreshed = checkpoint(initial, Array<number>(35).fill(0))
  const status = vi
    .spyOn(gameApi, 'getGameStatus')
    .mockResolvedValue({ run: refreshed } as GameStatus)
  const { result } = renderHook(() => useGameSession(vi.fn()))
  act(() => {
    result.current.install(initial)
    result.current.input.current.direction = 3
  })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1500)
  })
  act(() => {
    hidden.mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2000)
  })
  await act(async () => {
    hidden.mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
  })
  expect(send.mock.calls[0][2]).toEqual(Array<number>(14).fill(3))
  expect(status).not.toHaveBeenCalled()
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500)
  })
  expect(status).toHaveBeenCalledTimes(1)
})

it('resigns after a cursor mismatch forced recovery instead of stalling', async () => {
  const initial = playableRun()
  const behind = checkpoint(initial, [])
  const abandoned = { ...checkpoint(initial, []), status: 'abandoned' as const }
  const send = vi
    .spyOn(gameApi, 'sendInputs')
    .mockImplementation(async (_id, _from, inputs, quit) =>
      quit ? abandoned : checkpoint(initial, inputs)
    )
    .mockImplementationOnce(async (_id, _from, inputs) =>
      checkpoint(initial, inputs)
    )
    .mockImplementationOnce(async () => behind)
  const status = vi
    .spyOn(gameApi, 'getGameStatus')
    .mockResolvedValue({ run: behind } as Awaited<
      ReturnType<typeof gameApi.getGameStatus>
    >)
  const finished = vi.fn()
  const { result } = renderHook(() => useGameSession(finished))
  act(() => {
    result.current.install(initial)
    result.current.input.current.direction = 3
  })
  // The second synchronization is acknowledged behind the local cursor, which
  // drops the queue and asks for a recovery round.
  await act(async () => {
    await vi.advanceTimersByTimeAsync(4100)
  })
  expect(status).not.toHaveBeenCalled()
  await act(async () => {
    await result.current.quit()
  })
  expect(status).toHaveBeenCalledOnce()
  expect(send.mock.calls.at(-1)?.[3]).toBe(true)
  expect(result.current.run?.status).toBe('abandoned')
  expect(finished).toHaveBeenCalledTimes(1)
})
