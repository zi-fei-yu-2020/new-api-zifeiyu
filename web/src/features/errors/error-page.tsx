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

import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type ErrorPageProps = {
  status?: number
  title: string
  description: ReactNode
  children?: ReactNode
  className?: string
}

export function ErrorPage(props: ErrorPageProps) {
  const { status } = props
  const Title = status === undefined ? 'h1' : 'h2'
  const isTemporary = status === 429 || status === 503

  return (
    <div
      className={cn(
        'bg-background text-foreground grid min-h-svh w-full place-items-center px-3 py-8 sm:px-6 [[data-theme-preset=anthropic]_&]:[--ring:var(--foreground)]',
        props.className
      )}
    >
      <Card
        data-card-hover='false'
        className='w-full max-w-[40rem] min-w-0 flex-col items-start gap-4 rounded-2xl p-5 sm:flex-row sm:gap-7 sm:p-8'
      >
        {status !== undefined && (
          <h1
            className={cn(
              'border-border text-foreground max-w-full rounded-lg border px-3 py-2 font-mono text-xl leading-none font-medium wrap-anywhere tabular-nums sm:px-4 sm:py-3 sm:text-2xl',
              isTemporary &&
                'border-warning/40 bg-warning/10 text-warning-emphasis',
              !isTemporary &&
                status >= 500 &&
                'border-destructive/40 bg-destructive/10 text-destructive-emphasis'
            )}
          >
            {status}
          </h1>
        )}
        <div className='grid w-full min-w-0 gap-2.5 wrap-anywhere'>
          <Title className='text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl'>
            {props.title}
          </Title>
          <div className='text-muted-foreground grid max-w-[56ch] gap-2 text-sm leading-relaxed sm:text-base'>
            {props.description}
          </div>
          {props.children && (
            <div className='border-border mt-2 flex flex-wrap gap-2 border-t pt-4 *:h-auto *:min-h-11 *:max-w-full *:px-3 *:py-2 *:text-center *:wrap-anywhere *:whitespace-normal max-sm:*:w-full'>
              {props.children}
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
