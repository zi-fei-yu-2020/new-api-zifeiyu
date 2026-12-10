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
import { SlidersHorizontalIcon } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { PromptInputButton } from '@/components/ai-elements/prompt-input'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useIsMobile } from '@/hooks/use-mobile'
import { cn } from '@/lib/utils'

import {
  getParameterControlValueText,
  normalizeParameterNumberValue,
  PLAYGROUND_PARAMETER_CONTROLS,
  type PlaygroundParameterKey,
} from '../../lib/parameters/playground-parameters'
import type { ParameterEnabled, PlaygroundConfig } from '../../types'

type PlaygroundParameterPanelProps = {
  config: PlaygroundConfig
  disabled?: boolean
  onConfigChange: <K extends keyof PlaygroundConfig>(
    key: K,
    value: PlaygroundConfig[K]
  ) => void
  onParameterEnabledChange: (
    key: PlaygroundParameterKey,
    value: boolean
  ) => void
  parameterEnabled: ParameterEnabled
}

type PlaygroundParameterContentProps = PlaygroundParameterPanelProps & {
  compact?: boolean
}

function PlaygroundParameterContent({
  compact = false,
  config,
  disabled,
  onConfigChange,
  onParameterEnabledChange,
  parameterEnabled,
}: PlaygroundParameterContentProps) {
  const { t } = useTranslation()
  const panelId = useId()

  const updateParameterConfig = (
    key: PlaygroundParameterKey,
    value: number | null
  ) => {
    if (key === 'seed') {
      onConfigChange('seed', value)
      return
    }

    onConfigChange(key, value ?? 0)
  }

  return (
    <div
      className={cn(
        'divide-border min-h-0 flex-1 divide-y overflow-y-auto overscroll-contain',
        compact ? 'px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]' : 'px-4'
      )}
    >
      {PLAYGROUND_PARAMETER_CONTROLS.map((control) => {
        const enabled = parameterEnabled[control.key]
        const value = config[control.key]
        const controlId = `${panelId}-${control.key}`
        const labelId = `${controlId}-label`
        const label = t(control.labelKey)

        return (
          <div className='grid min-w-0 gap-2.5 py-3' key={control.key}>
            <div className='flex items-start justify-between gap-3'>
              <div className='min-w-0 space-y-1'>
                <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
                  <label
                    id={labelId}
                    className='text-sm leading-snug font-medium wrap-anywhere'
                    htmlFor={
                      control.valueType === 'number' ? controlId : undefined
                    }
                  >
                    {label}
                  </label>
                  <span className='text-popover-foreground text-sm font-medium wrap-anywhere tabular-nums'>
                    {t(getParameterControlValueText(control.key, value))}
                  </span>
                </div>
                <p className='text-muted-foreground text-sm/relaxed wrap-anywhere'>
                  {t(control.descriptionKey)}
                </p>
              </div>

              <Switch
                aria-label={t('Enable {{parameter}}', { parameter: label })}
                className='shrink-0'
                checked={enabled}
                disabled={disabled}
                onCheckedChange={(checked) =>
                  onParameterEnabledChange(control.key, checked)
                }
                size='sm'
              />
            </div>

            {control.valueType === 'slider' ? (
              <Slider
                aria-labelledby={labelId}
                className='py-2.5'
                disabled={disabled || !enabled}
                max={control.max}
                min={control.min}
                onValueChange={(nextValue) => {
                  const firstValue = Array.isArray(nextValue)
                    ? nextValue[0]
                    : nextValue
                  updateParameterConfig(
                    control.key,
                    normalizeParameterNumberValue(control.key, firstValue)
                  )
                }}
                step={control.step}
                value={[Number(value)]}
              />
            ) : (
              <Input
                disabled={disabled || !enabled}
                id={controlId}
                className='h-10 text-base sm:h-9 sm:text-sm'
                inputMode='numeric'
                max={control.max}
                min={control.min}
                onChange={(event) => {
                  updateParameterConfig(
                    control.key,
                    normalizeParameterNumberValue(
                      control.key,
                      event.target.value
                    )
                  )
                }}
                step={control.step}
                type='number'
                value={value ?? ''}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

export function PlaygroundParameterPanel(props: PlaygroundParameterPanelProps) {
  const { t } = useTranslation()
  const isMobile = useIsMobile()
  const title = t('Parameter settings')
  const description = t('Only enabled parameters are sent with the request.')
  const trigger = (
    <PromptInputButton
      aria-label={t('Parameters')}
      className='h-auto min-h-10 max-w-36 min-w-10 rounded-lg px-2.5 py-1.5 whitespace-normal'
      disabled={props.disabled}
      variant='outline'
    >
      <SlidersHorizontalIcon size={16} aria-hidden='true' />
      <span className='sr-only wrap-anywhere @sm/playground:not-sr-only'>
        {t('Parameters')}
      </span>
    </PromptInputButton>
  )

  if (isMobile) {
    return (
      <Sheet>
        <Tooltip>
          <TooltipTrigger render={<SheetTrigger render={trigger} />} />
          <TooltipContent>
            <p>{t('Parameters')}</p>
          </TooltipContent>
        </Tooltip>
        <SheetContent
          className='max-h-[85dvh] gap-0 rounded-t-xl'
          side='bottom'
        >
          <SheetHeader className='shrink-0 pe-14'>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription className='text-sm/relaxed'>
              {description}
            </SheetDescription>
          </SheetHeader>
          <PlaygroundParameterContent {...props} compact />
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger render={<PopoverTrigger render={trigger} />} />
        <TooltipContent>
          <p>{t('Parameters')}</p>
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        align='end'
        className='max-h-[min(32rem,var(--available-height,85dvh))] w-[23rem] max-w-[calc(100vw-2rem)] gap-0 overflow-hidden p-0'
        collisionPadding={8}
        side='bottom'
        sideOffset={8}
      >
        <PopoverHeader className='border-border shrink-0 gap-1 border-b px-4 py-3'>
          <PopoverTitle>{title}</PopoverTitle>
          <PopoverDescription className='text-sm/relaxed'>
            {description}
          </PopoverDescription>
        </PopoverHeader>
        <PlaygroundParameterContent {...props} />
      </PopoverContent>
    </Popover>
  )
}
