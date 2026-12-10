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
import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { FormDirtyIndicator } from '../components/form-dirty-indicator'
import { SettingsSwitchField } from '../components/settings-form-layout'
import { SettingsPageFormActions } from '../components/settings-page-context'

type SettingsCollectionToolbarProps = {
  enabled: boolean
  hasChanges: boolean
  isSaving: boolean
  onEnabledChange: (enabled: boolean) => void
  onSave: () => void
  children: ReactNode
}

export function SettingsCollectionToolbar(
  props: SettingsCollectionToolbarProps
) {
  const { t } = useTranslation()
  const toggleId = useId()

  return (
    <>
      <SettingsPageFormActions
        onSave={props.onSave}
        isSaving={props.isSaving}
        isSaveDisabled={!props.hasChanges}
        saveLabel='Save Settings'
        hasUnsavedChanges={props.hasChanges}
        status={<FormDirtyIndicator inline isDirty={props.hasChanges} />}
      />
      <div className='border-border bg-muted/30 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b px-3 py-2.5 sm:px-4'>
        <div className='flex min-w-0 flex-wrap gap-2 [&>button]:h-auto [&>button]:min-h-8 [&>button]:max-w-full [&>button]:py-1.5 [&>button]:wrap-anywhere [&>button]:whitespace-normal'>
          {props.children}
        </div>
        <SettingsSwitchField
          controlId={toggleId}
          checked={props.enabled}
          onCheckedChange={props.onEnabledChange}
          label={t('Enabled')}
          className='py-0'
        />
      </div>
    </>
  )
}
