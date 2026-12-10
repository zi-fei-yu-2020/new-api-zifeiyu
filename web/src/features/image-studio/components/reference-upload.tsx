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

import { ImagePlus, Replace, X } from 'lucide-react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

import type { ReferenceImage } from '../types'

type ReferenceUploadProps = {
  image: ReferenceImage | null
  error: string | null
  onSelect: (file: File) => void
  onRemove: () => void
}

export function ReferenceUpload(props: ReferenceUploadProps) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)

  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
        <label htmlFor='studio-reference' className='text-sm font-semibold'>
          {t('Reference image')}
        </label>
        <span className='studio-caption'>
          {t('Uploaded only when generating')}
        </span>
      </div>
      {/* A single reference file is retained as a File for the multipart edit API.
          PromptInput attachments are chat message parts, not file form values. */}
      <input
        id='studio-reference'
        ref={input}
        type='file'
        accept='image/png,image/jpeg,image/webp'
        className='sr-only'
        tabIndex={-1}
        aria-describedby='studio-reference-help'
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) props.onSelect(file)
          event.target.value = ''
        }}
      />
      {props.image ? (
        <div className='border-border bg-card flex items-center gap-2 rounded-lg border p-2'>
          <img
            src={props.image.url}
            alt={t('Reference image')}
            className='size-12 shrink-0 rounded-sm object-cover'
          />
          <div className='min-w-0 flex-1'>
            <p className='text-xs wrap-anywhere'>{props.image.file.name}</p>
            <Button
              variant='ghost'
              className='mt-1 h-auto min-h-11 max-w-full px-1 text-xs whitespace-normal'
              onClick={() => input.current?.click()}
            >
              <Replace size={14} aria-hidden='true' />
              {t('Replace image')}
            </Button>
          </div>
          <Button
            variant='ghost'
            size='icon'
            className='size-11'
            aria-label={t('Remove reference image')}
            onClick={props.onRemove}
          >
            <X size={16} aria-hidden='true' />
          </Button>
        </div>
      ) : (
        <Button
          variant='outline'
          className='border-input h-auto min-h-20 w-full gap-2 border-dashed px-3 py-3 text-start text-sm whitespace-normal'
          onClick={() => input.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            const file = event.dataTransfer.files[0]
            if (file) props.onSelect(file)
          }}
        >
          <ImagePlus size={24} strokeWidth={1.5} aria-hidden='true' />
          <span>{t('Upload or drop a reference image')}</span>
        </Button>
      )}
      <p id='studio-reference-help' className='studio-caption'>
        {t('PNG, JPG or WebP, up to 10 MB.')}
      </p>
      {props.error && (
        <p role='alert' className='text-destructive text-xs leading-relaxed'>
          {t(props.error)}
        </p>
      )}
    </div>
  )
}
