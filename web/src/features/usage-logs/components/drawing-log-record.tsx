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
import type { Row } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'

import { LogRecordField, LogRecordValue } from './log-record-field'

export function DrawingLogRecord<TData>(props: { row: Row<TData> }) {
  const { t } = useTranslation()
  const cells = new Map(
    props.row.getVisibleCells().map((cell) => [cell.column.id, cell])
  )
  const prompt = cells.get('prompt')
  const image = cells.get('image_url')
  const error = cells.get('fail_reason')
  const submitResult = cells.get('code')
  const hasError = Boolean(error?.getValue())

  return (
    <article className='grid min-w-0 content-start gap-3'>
      <header className='flex min-w-0 flex-wrap items-start justify-between gap-2'>
        <LogRecordValue cell={cells.get('action')} className='font-semibold' />
        {submitResult && (
          <dl>
            <LogRecordField label={t('Submit Result')} cell={submitResult} />
          </dl>
        )}
      </header>

      {(prompt || image || hasError) && (
        <dl className='border-border bg-secondary/30 divide-border grid min-w-0 divide-y rounded-lg border'>
          <LogRecordField
            label={t('Prompt')}
            cell={prompt}
            className='px-3 py-3 [&_button]:min-h-8 [&_button]:!max-w-full [&_button>span]:line-clamp-3 [&_button>span]:whitespace-normal'
          />
          <LogRecordField
            label={t('Image')}
            cell={image}
            className='flex min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-2'
          />
          {hasError && (
            <LogRecordField
              label={t('Fail Reason')}
              cell={error}
              className='px-3 py-2.5'
            />
          )}
        </dl>
      )}

      <dl className='grid min-w-0 grid-cols-2 gap-x-3 gap-y-2.5'>
        <LogRecordField
          label={t('Submit Time')}
          cell={cells.get('submit_time')}
        />
        <LogRecordField label={t('Task ID')} cell={cells.get('mj_id')} />
        <LogRecordField label={t('Progress')} cell={cells.get('progress')} />
        <LogRecordField label={t('Duration')} cell={cells.get('duration')} />
        <LogRecordField label={t('Channel')} cell={cells.get('channel_id')} />
      </dl>
    </article>
  )
}
