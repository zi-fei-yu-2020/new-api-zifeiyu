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
import { flexRender, type Cell } from '@tanstack/react-table'

import { cn } from '@/lib/utils'

type LogRecordValueProps<TData> = {
  cell?: Cell<TData, unknown>
  className?: string
}

export function LogRecordValue<TData>(props: LogRecordValueProps<TData>) {
  if (!props.cell) return null

  return (
    <div className={cn('min-w-0 max-w-full wrap-anywhere', props.className)}>
      {flexRender(props.cell.column.columnDef.cell, props.cell.getContext())}
    </div>
  )
}

export function LogRecordField<TData>(
  props: LogRecordValueProps<TData> & { label: string }
) {
  if (!props.cell) return null

  return (
    <div className={cn('grid min-w-0 content-start gap-1', props.className)}>
      <dt className='text-muted-foreground text-xs wrap-anywhere'>
        {props.label}
      </dt>
      <dd className='min-w-0 text-sm wrap-anywhere [&_button]:max-w-full'>
        {flexRender(props.cell.column.columnDef.cell, props.cell.getContext())}
      </dd>
    </div>
  )
}
