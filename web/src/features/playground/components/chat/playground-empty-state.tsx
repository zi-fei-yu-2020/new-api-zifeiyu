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
import {
  BarChartIcon,
  CodeSquareIcon,
  CornerDownLeftIcon,
  GraduationCapIcon,
  NotepadTextIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
} from '@/components/ui/empty'

type PlaygroundEmptyStateProps = {
  onSelectPrompt: (prompt: string) => void
}

const starterPrompts = [
  { icon: BarChartIcon, text: 'Analyze data' },
  { icon: NotepadTextIcon, text: 'Summarize text' },
  { icon: CodeSquareIcon, text: 'Code' },
  { icon: GraduationCapIcon, text: 'Get advice' },
]

export function PlaygroundEmptyState({
  onSelectPrompt,
}: PlaygroundEmptyStateProps) {
  const { t } = useTranslation()

  return (
    <Empty className='mx-auto flex max-w-xl items-stretch gap-4 px-0 py-5 text-start @xl/playground:gap-6 @xl/playground:px-2'>
      <EmptyHeader className='max-w-none min-w-0 items-start gap-1.5'>
        <h2 className='text-2xl leading-tight font-semibold tracking-tight text-balance @xl/playground:text-3xl'>
          {t('Start a playground chat')}
        </h2>
        <EmptyDescription className='max-w-prose leading-relaxed'>
          {t(
            'Test a model with a starter prompt, or write your own request below.'
          )}
        </EmptyDescription>
      </EmptyHeader>

      <EmptyContent className='border-border grid max-w-none grid-cols-1 items-stretch gap-1 border-y py-1 @xl/playground:grid-cols-2'>
        {starterPrompts.map(({ icon: Icon, text }) => {
          const prompt = t(text)

          return (
            <Button
              className='group hover:bg-secondary hover:text-secondary-foreground h-auto min-h-11 min-w-0 justify-start gap-2.5 rounded-lg px-2 py-1.5 text-start whitespace-normal'
              key={text}
              onClick={() => onSelectPrompt(prompt)}
              variant='ghost'
            >
              <Icon className='text-primary size-4' aria-hidden='true' />
              <span className='min-w-0 flex-1 wrap-anywhere'>{prompt}</span>
              <CornerDownLeftIcon
                className='text-muted-foreground/70 group-hover:text-primary size-3.5'
                aria-hidden='true'
              />
            </Button>
          )
        })}
      </EmptyContent>
    </Empty>
  )
}
