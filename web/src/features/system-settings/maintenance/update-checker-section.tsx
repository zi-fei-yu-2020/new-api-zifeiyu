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
import { useTranslation } from 'react-i18next'

import { SystemUpdateAction } from '@/features/system-update/system-update-action'
import { useStatus } from '@/hooks/use-status'
import { formatTimestamp } from '@/lib/format'

import { SettingsSection } from '../components/settings-section'

type UpdateCheckerSectionProps = {
  currentVersion?: string | null
  startTime?: number | null
}

export function UpdateCheckerSection(props: UpdateCheckerSectionProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const uptime = props.startTime
    ? formatTimestamp(props.startTime)
    : t('Unknown')
  const version = status?.version || props.currentVersion || t('Unknown')

  return (
    <SettingsSection title={t('System maintenance')} className='max-w-4xl'>
      <div className='divide-border divide-y'>
        <dl className='divide-border divide-y'>
          <div className='flex min-w-0 flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pb-4'>
            <dt className='text-muted-foreground text-sm'>
              {t('Current version')}
            </dt>
            <dd className='min-w-0 font-mono text-base font-semibold wrap-anywhere'>
              {version}
            </dd>
          </div>
          <div className='flex min-w-0 flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-4'>
            <dt className='text-muted-foreground text-sm'>
              {t('Uptime since')}
            </dt>
            <dd className='min-w-0 text-sm font-medium wrap-anywhere tabular-nums'>
              {uptime}
            </dd>
          </div>
        </dl>
        <div className='flex flex-wrap items-center gap-2 pt-4'>
          <SystemUpdateAction compact={false} />
        </div>
      </div>
    </SettingsSection>
  )
}
