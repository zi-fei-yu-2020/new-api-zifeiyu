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

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

import { STUDIO_RATIOS, type StudioProtocol, type StudioRatio } from '../types'

type StudioRatioPickerProps = {
  ratio: StudioRatio
  generating: boolean
  protocol: StudioProtocol
  model: string
  onRatioChange: (value: StudioRatio) => void
}

export function StudioRatioPicker(props: StudioRatioPickerProps) {
  const { t } = useTranslation()
  const restrictWideRatio =
    props.protocol === 'images' &&
    props.model.toLowerCase().includes('gpt-image')

  return (
    <div className='studio-frame-toolbar @container/frame'>
      <span id='studio-ratio-title' className='text-sm font-medium'>
        {t('Aspect ratio')}
      </span>
      <ToggleGroup
        aria-labelledby='studio-ratio-title'
        value={[props.ratio]}
        disabled={props.generating}
        spacing={1}
        onValueChange={(values) => {
          const ratio = STUDIO_RATIOS.find((item) => item.value === values[0])
          if (ratio) props.onRatioChange(ratio.value)
        }}
        className='studio-ratios grid w-full grid-cols-4 gap-1 @lg/frame:w-76'
      >
        {STUDIO_RATIOS.map((ratio) => (
          <ToggleGroupItem
            key={ratio.value}
            value={ratio.value}
            disabled={restrictWideRatio && ratio.value === '16:9'}
            className='h-auto min-h-11 min-w-0 flex-col gap-1 rounded-md px-1 py-1.5 text-xs tabular-nums @lg/frame:flex-row @lg/frame:gap-1.5'
          >
            <span
              aria-hidden='true'
              className='block h-3 max-w-full border border-current'
              style={{ aspectRatio: ratio.width / ratio.height }}
            />
            {ratio.value}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
