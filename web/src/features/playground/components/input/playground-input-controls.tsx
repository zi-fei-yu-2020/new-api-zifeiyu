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
import { SendIcon, SquareIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { PromptInputButton } from '@/components/ai-elements/prompt-input'

type PlaygroundInputControlsProps = {
  canSubmit: boolean
  shouldShowStop: boolean
  onStop?: () => void
  tools: ReactNode
}

export function PlaygroundInputControls({
  canSubmit,
  shouldShowStop,
  onStop,
  tools,
}: PlaygroundInputControlsProps) {
  const { t } = useTranslation()

  return (
    <div className='grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2'>
      <div className='flex min-w-0 flex-wrap items-center'>{tools}</div>
      <PromptInputButton
        className='h-10 min-w-10 rounded-lg px-3'
        disabled={!shouldShowStop && !canSubmit}
        onClick={shouldShowStop ? onStop : undefined}
        type={shouldShowStop ? 'button' : 'submit'}
        variant={shouldShowStop ? 'destructive' : 'default'}
      >
        {shouldShowStop ? (
          <SquareIcon className='size-4 fill-current' aria-hidden='true' />
        ) : (
          <SendIcon className='size-4' aria-hidden='true' />
        )}
        <span className='sr-only @sm/playground:not-sr-only'>
          {shouldShowStop ? t('Stop') : t('Send')}
        </span>
      </PromptInputButton>
    </div>
  )
}
