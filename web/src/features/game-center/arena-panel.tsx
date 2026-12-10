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
import type { ReactNode } from 'react'

import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export function ArenaFrame(props: { children: ReactNode }) {
  return (
    <div className='border-border bg-muted min-w-0 rounded-xl border p-1.5 sm:p-2'>
      <div className='game-screen bg-card relative isolate mx-auto grid max-w-[54rem] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-lg [&>*]:[grid-area:1/1] [&>canvas]:self-center'>
        {props.children}
      </div>
    </div>
  )
}

export function ArenaStat(props: {
  label: string
  children: ReactNode
  detail?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'game-readout row-span-3 grid min-w-0 grid-rows-subgrid gap-1 px-2.5 py-2 sm:px-4 sm:py-3',
        props.className
      )}
    >
      <dt className='text-muted-foreground text-xs leading-snug [overflow-wrap:anywhere]'>
        {props.label}
      </dt>
      <dd className='text-foreground text-lg leading-none font-semibold tracking-tight [overflow-wrap:anywhere] tabular-nums sm:text-2xl'>
        {props.children}
      </dd>
      {props.detail && <dd className='mt-1 min-w-0'>{props.detail}</dd>}
    </div>
  )
}

export function ArenaHealthBar(props: {
  label: string
  value: number
  max: number
  className?: string
}) {
  return (
    <Progress
      aria-label={props.label}
      value={props.value}
      max={props.max}
      className={cn(
        '[&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-indicator]]:bg-success',
        props.className
      )}
    />
  )
}
