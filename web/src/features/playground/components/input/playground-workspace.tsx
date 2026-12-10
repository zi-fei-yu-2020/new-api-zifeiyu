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
import { FlaskConical } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import {
  PromptInput,
  PromptInputFooter,
  PromptInputTextarea,
  type PromptInputMessage,
} from '@/components/ai-elements/prompt-input'
import { ModelGroupSelector } from '@/components/model-group-selector'
import { IconBadge } from '@/components/ui/icon-badge'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

import { getInputControlState, getSubmittableInputText } from '../../lib'
import type {
  ModelOption,
  GroupOption,
  ParameterEnabled,
  PlaygroundConfig,
} from '../../types'
import { PlaygroundInputControls } from './playground-input-controls'
import { PlaygroundInputTools } from './playground-input-tools'
import { PlaygroundParameterPanel } from './playground-parameter-panel'

interface PlaygroundWorkspaceProps {
  children: ReactNode
  config: PlaygroundConfig
  onSubmit: (text: string) => void
  onStop?: () => void
  disabled?: boolean
  isGenerating?: boolean
  models: ModelOption[]
  modelValue: string
  onModelChange: (value: string) => void
  isModelLoading?: boolean
  groups: GroupOption[]
  groupValue: string
  onGroupChange: (value: string) => void
  hasMessages?: boolean
  onConfigChange: <K extends keyof PlaygroundConfig>(
    key: K,
    value: PlaygroundConfig[K]
  ) => void
  onClearMessages?: () => void
  onParameterEnabledChange: (
    key: keyof ParameterEnabled,
    value: boolean
  ) => void
  parameterEnabled: ParameterEnabled
}

export function PlaygroundWorkspace({
  children,
  config,
  onSubmit,
  onStop,
  disabled,
  isGenerating,
  models,
  modelValue,
  onModelChange,
  isModelLoading = false,
  groups,
  groupValue,
  onGroupChange,
  hasMessages = false,
  onConfigChange,
  onClearMessages,
  onParameterEnabledChange,
  parameterEnabled,
}: PlaygroundWorkspaceProps) {
  const { t } = useTranslation()
  const headingId = useId()
  const [text, setText] = useState('')
  const promptLabel = t('Ask anything')
  const { canSubmit, isSelectorDisabled, shouldShowStop } =
    getInputControlState({
      disabled,
      groups,
      hasStopHandler: Boolean(onStop),
      isGenerating,
      isModelLoading,
      models,
      text,
    })

  const handleSubmit = (message: PromptInputMessage) => {
    const submittableText = getSubmittableInputText(message, disabled)

    if (!submittableText) return
    onSubmit(submittableText)
    setText('')
  }

  return (
    <div className='bg-background @container/playground grid min-h-0 min-w-0 flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden'>
      <section
        aria-labelledby={headingId}
        className='bg-card @3xl/playground:border-border mx-auto flex min-h-0 w-full max-w-[74rem] min-w-0 flex-col overflow-hidden @3xl/playground:my-3 @3xl/playground:w-[calc(100%-1.5rem)] @3xl/playground:rounded-2xl @3xl/playground:border'
      >
        <header className='border-border flex shrink-0 flex-col gap-1.5 border-b px-3 py-2 @xl/playground:flex-row @xl/playground:items-center @xl/playground:justify-between @xl/playground:gap-4 @xl/playground:px-6 @xl/playground:py-3'>
          <div className='flex min-w-0 items-center gap-2.5'>
            <IconBadge>
              <FlaskConical />
            </IconBadge>
            <h1
              id={headingId}
              className='text-lg font-semibold tracking-tight wrap-anywhere @xl/playground:text-xl'
            >
              {t('Playground')}
            </h1>
          </div>
          <div className='grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2'>
            <Label className='has-[:focus-visible]:ring-ring/55 block min-w-0 rounded-lg has-[:focus-visible]:ring-2'>
              <span className='sr-only'>{t('Model')}</span>
              <ModelGroupSelector
                className={cn(
                  'bg-card focus-visible:border-ring min-h-10 w-full max-w-full rounded-lg @xl/playground:max-w-64',
                  models.some((model) => model.value === modelValue) &&
                    'enabled:border-primary/40 enabled:bg-primary/6 enabled:text-primary enabled:hover:bg-primary/10 enabled:hover:text-primary'
                )}
                selectedModel={modelValue}
                models={models}
                onModelChange={onModelChange}
                selectedGroup={groupValue}
                groups={groups}
                onGroupChange={onGroupChange}
                disabled={isSelectorDisabled}
              />
            </Label>
            <PlaygroundParameterPanel
              config={config}
              disabled={disabled}
              onConfigChange={onConfigChange}
              onParameterEnabledChange={onParameterEnabledChange}
              parameterEnabled={parameterEnabled}
            />
          </div>
        </header>

        <div className='flex min-h-0 min-w-0 flex-1 flex-col'>{children}</div>

        <footer className='border-border bg-background shrink-0 border-t pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] @xl/playground:pt-3 @xl/playground:pb-[max(0.75rem,env(safe-area-inset-bottom))]'>
          <PromptInput
            className='mx-auto max-w-4xl px-3 @xl/playground:px-6'
            groupClassName='border-input bg-card overflow-hidden rounded-xl transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30'
            onSubmit={handleSubmit}
          >
            <PromptInputTextarea
              aria-label={promptLabel}
              autoComplete='off'
              autoCorrect='off'
              autoCapitalize='off'
              spellCheck={false}
              className='max-h-[min(12rem,30dvh)] min-h-[min(3.75rem,24dvh)] px-3 pt-2.5 pb-1.5 text-base leading-6 break-normal wrap-anywhere @xl/playground:min-h-[min(5rem,24dvh)] @xl/playground:px-4 @xl/playground:pt-3'
              disabled={disabled}
              onChange={(event) => setText(event.target.value)}
              placeholder={promptLabel}
              value={text}
            />
            <PromptInputFooter className='border-border border-t px-2 py-1.5 @xl/playground:px-3'>
              <PlaygroundInputControls
                canSubmit={canSubmit}
                shouldShowStop={shouldShowStop}
                onStop={onStop}
                tools={
                  <PlaygroundInputTools
                    disabled={disabled}
                    hasMessages={hasMessages}
                    onClearMessages={onClearMessages}
                  />
                }
              />
            </PromptInputFooter>
          </PromptInput>
        </footer>
      </section>
    </div>
  )
}
