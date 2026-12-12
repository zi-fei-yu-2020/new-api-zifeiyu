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
/**
 * Column definitions factory
 */
import type { ColumnDef } from '@tanstack/react-table'
import { useMemo } from 'react'

import { useCommonLogsColumns } from '../components/columns/common-logs-columns'
import { useDrawingLogsColumns } from '../components/columns/drawing-logs-columns'
import { useTaskLogsColumns } from '../components/columns/task-logs-columns'
import type { LogCategory } from '../types'

const LEADING_LOG_COLUMNS: Record<LogCategory, readonly string[]> = {
  common: [
    'created_at',
    'channel',
    'user',
    'token_name',
    'model_name',
    'is_stream',
    'prompt_tokens',
    'quota',
    'use_time',
    'content',
  ],
  drawing: ['prompt', 'image_url', 'action', 'submit_time'],
  task: ['task_id', 'status', 'progress', 'submit_time', 'duration'],
}

/**
 * Get column definitions based on log category
 * Returns any[] due to different log types (UsageLog, MjProxy log, TaskLog)
 */
export function useColumnsByCategory(
  logCategory: LogCategory,
  isAdmin: boolean,
  isRoot: boolean,
  showBillingSource = false
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): ColumnDef<any>[] {
  const commonColumns = useCommonLogsColumns(isAdmin, isRoot, showBillingSource)
  const drawingColumns = useDrawingLogsColumns(isAdmin)
  const taskColumns = useTaskLogsColumns(isAdmin, isRoot)

  return useMemo(() => {
    const columns = {
      common: commonColumns,
      drawing: drawingColumns,
      task: taskColumns,
    }[logCategory]
    const byId = new Map(
      columns.map((column) => [
        column.id ?? ('accessorKey' in column ? column.accessorKey : undefined),
        column,
      ])
    )
    const leading = LEADING_LOG_COLUMNS[logCategory].flatMap((id) => {
      const column = byId.get(id)
      return column ? [column] : []
    })
    return [
      ...leading,
      ...columns.filter((column) => !leading.includes(column)),
    ]
  }, [logCategory, commonColumns, drawingColumns, taskColumns])
}
