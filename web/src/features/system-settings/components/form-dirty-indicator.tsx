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
import { useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'

import { SettingsPageContext } from './settings-context'

type SettingsPageTitleStatusPortalProps = {
  children: ReactNode
}

export function SettingsPageTitleStatusPortal(
  props: SettingsPageTitleStatusPortalProps
) {
  const { titleStatusContainer } = useContext(SettingsPageContext)

  if (!titleStatusContainer) return null

  return createPortal(props.children, titleStatusContainer)
}

type FormDirtyIndicatorProps = {
  isDirty: boolean
  message?: string
  inline?: boolean
}

/**
 * Status indicator for unsaved form changes.
 *
 * @example
 * ```tsx
 * <FormDirtyIndicator isDirty={form.formState.isDirty} />
 * ```
 */
export function FormDirtyIndicator({
  isDirty,
  message,
  inline,
}: FormDirtyIndicatorProps) {
  const { t } = useTranslation()
  if (!isDirty) return null

  const status = (
    <span
      role='status'
      className='bg-warning/10 text-warning-emphasis ring-warning/20 inline-flex min-h-5 max-w-full items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium wrap-anywhere ring-1 ring-inset'
    >
      <span
        aria-hidden='true'
        className='bg-warning size-1.5 shrink-0 rounded-full'
      />
      {message ? t(message) : t('Unsaved changes')}
    </span>
  )
  return inline ? (
    status
  ) : (
    <SettingsPageTitleStatusPortal>{status}</SettingsPageTitleStatusPortal>
  )
}
