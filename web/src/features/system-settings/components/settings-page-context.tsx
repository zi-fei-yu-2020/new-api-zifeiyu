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
import { RotateCcw, Save } from 'lucide-react'
import {
  useContext,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { PageFooterPortal } from '@/components/layout/components/page-footer'
import { Button } from '@/components/ui/button'

import { FormDirtyIndicator } from './form-dirty-indicator'
import { FormNavigationGuard } from './form-navigation-guard'
import { SettingsPageContext } from './settings-context'

type SettingsPageProviderProps = {
  actionsContainer?: HTMLDivElement | null
  actionsInFooter?: boolean
  titleStatusContainer?: HTMLElement | null
  children: ReactNode
  suppressSectionHeader?: boolean
}

export function SettingsPageProvider(props: SettingsPageProviderProps) {
  return (
    <SettingsPageContext.Provider
      value={{
        actionsContainer: props.actionsContainer ?? null,
        actionsInFooter: props.actionsInFooter ?? false,
        titleStatusContainer: props.titleStatusContainer ?? null,
        suppressSectionHeader: props.suppressSectionHeader ?? true,
      }}
    >
      {props.children}
    </SettingsPageContext.Provider>
  )
}

export function useSuppressSettingsSectionHeader() {
  return useContext(SettingsPageContext).suppressSectionHeader
}

export { SettingsPageTitleStatusPortal } from './form-dirty-indicator'

type SettingsPageActionsPortalProps = {
  children: ReactNode
}

export function SettingsPageActionsPortal(
  props: SettingsPageActionsPortalProps
) {
  const { actionsContainer, actionsInFooter } = useContext(SettingsPageContext)

  if (!actionsContainer && !actionsInFooter) return null

  const actions = (
    <div className='flex min-w-0 flex-wrap items-center justify-end gap-2 [@media(max-height:360px)]:max-h-[30dvh] [@media(max-height:360px)]:overflow-y-auto'>
      {props.children}
    </div>
  )
  return actionsContainer ? (
    createPortal(actions, actionsContainer)
  ) : (
    <PageFooterPortal>{actions}</PageFooterPortal>
  )
}

type SettingsPageFormActionsProps = {
  onSave: () => void
  onReset?: () => void
  isSaving?: boolean
  isSaveDisabled?: boolean
  isResetDisabled?: boolean
  saveLabel?: string
  savingLabel?: string
  resetLabel?: string
  resetVariant?: ComponentProps<typeof Button>['variant']
  saveButtonRef?: RefObject<HTMLButtonElement | null>
  status?: ReactNode
  hasUnsavedChanges?: boolean
  /** Set to false when the form already supplies its own navigation guard. */
  guardNavigation?: boolean
}

export function SettingsPageFormActions(props: SettingsPageFormActionsProps) {
  const { t } = useTranslation()
  const { actionsInFooter } = useContext(SettingsPageContext)
  const form = useFormContext()
  // Collections and compound editors pass their own draft state. Ordinary
  // settings forms use the same baseline as their fields and reset action.
  const changed =
    props.hasUnsavedChanges ??
    (actionsInFooter ? form?.formState.isDirty : undefined)
  const saving =
    props.isSaving || (actionsInFooter && form?.formState.isSubmitting)
  const disabled =
    saving || props.isSaveDisabled || (actionsInFooter && changed === false)
  const status =
    props.status ?? (changed && <FormDirtyIndicator inline isDirty />)
  const saveLabel = saving
    ? (props.savingLabel ?? 'Saving...')
    : (props.saveLabel ?? 'Save Changes')

  return (
    <SettingsPageActionsPortal>
      {actionsInFooter &&
        props.guardNavigation !== false &&
        changed !== undefined && <FormNavigationGuard when={changed} />}
      {status && <div className='me-auto min-w-0 empty:hidden'>{status}</div>}
      {props.onReset && (
        <Button
          type='button'
          size='sm'
          className='h-auto min-h-8 max-w-full py-1.5 wrap-anywhere whitespace-normal pointer-coarse:min-h-11'
          variant={props.resetVariant ?? 'outline'}
          onClick={props.onReset}
          disabled={props.isResetDisabled || saving}
        >
          <RotateCcw data-icon='inline-start' />
          <span>{t(props.resetLabel ?? 'Reset')}</span>
        </Button>
      )}
      <Button
        ref={props.saveButtonRef}
        type='button'
        size='sm'
        className='h-auto min-h-8 max-w-full py-1.5 wrap-anywhere whitespace-normal pointer-coarse:min-h-11'
        onClick={props.onSave}
        disabled={disabled}
      >
        <Save data-icon='inline-start' />
        <span>{t(saveLabel)}</span>
      </Button>
    </SettingsPageActionsPortal>
  )
}
