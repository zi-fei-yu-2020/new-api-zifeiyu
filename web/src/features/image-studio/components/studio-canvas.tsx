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

import { ArrowUpRight, Expand, Image, Scan } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import architecture from '@/assets/studio-architecture.webp'
import botanical from '@/assets/studio-botanical.webp'
import stillLife from '@/assets/studio-still-life.webp'
import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'

import { STUDIO_RATIOS, type ReferenceImage, type StudioRatio } from '../types'

type StudioCanvasProps = {
  ratio: StudioRatio
  count: string
  reference: ReferenceImage | null
  onImageError: () => void
  onInspiration: (prompt: string) => void
}

export function StudioCanvas(props: StudioCanvasProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const ratio =
    STUDIO_RATIOS.find((item) => item.value === props.ratio) ?? STUDIO_RATIOS[0]
  const inspirations = [
    {
      title: t('Architectural light'),
      image: architecture,
      prompt: t(
        'A minimalist white building by the sea, afternoon sunlight crossing an archway, quiet shadows, architectural photography, restrained composition.'
      ),
    },
    {
      title: t('Product still life'),
      image: stillLife,
      prompt: t(
        'A clear glass perfume bottle on a stone plinth, soft side lighting, delicate reflections, an uncluttered backdrop, editorial product photography.'
      ),
    },
    {
      title: t('Botanical study'),
      image: botanical,
      prompt: t(
        'A single branch in a ceramic vase, fine leaf details, natural window light, generous negative space, black and white fine art photography.'
      ),
    },
  ]

  return (
    <section aria-label={t('Canvas preview')} className='studio-result min-w-0'>
      <div className='flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1'>
        <h2 className='flex items-center gap-2 text-base leading-snug font-semibold'>
          <Scan size={16} strokeWidth={1.5} aria-hidden='true' />
          {t('Canvas preview')}
        </h2>
        <span className='studio-caption tabular-nums'>
          {t('Image count: {{count}}', { count: Number(props.count) })}
        </span>
      </div>

      <div className='studio-canvas'>
        <div className='studio-canvas-caption'>
          <span>
            {props.reference
              ? t('Reference preview')
              : t('Your creative space')}
          </span>
          <span className='shrink-0 tabular-nums'>{props.ratio}</span>
        </div>
        <div
          className='studio-paper'
          style={
            { '--studio-ratio': ratio.width / ratio.height } as CSSProperties
          }
        >
          <span className='studio-crop studio-crop-tl' aria-hidden='true' />
          <span className='studio-crop studio-crop-tr' aria-hidden='true' />
          <span className='studio-crop studio-crop-bl' aria-hidden='true' />
          <span className='studio-crop studio-crop-br' aria-hidden='true' />
          {props.reference ? (
            <img
              src={props.reference.url}
              alt={t('Reference preview')}
              className='absolute inset-0 size-full rounded-[inherit] object-contain'
              onError={props.onImageError}
            />
          ) : (
            <Image
              size={32}
              strokeWidth={1}
              className='studio-paper-mark'
              aria-hidden='true'
            />
          )}
        </div>
        <div className='studio-canvas-bottom'>
          {props.reference ? (
            <>
              <span>{t('Original image · preview only')}</span>
              <Button
                variant='ghost'
                size='icon'
                className='size-11 shrink-0'
                aria-label={t('Enlarge reference image')}
                onClick={() => setExpanded(true)}
              >
                <Expand size={16} aria-hidden='true' />
              </Button>
            </>
          ) : (
            <div className='studio-empty-caption'>
              <div>
                <h3 className='text-card-foreground text-sm leading-snug font-semibold'>
                  {t('Make room for imagination.')}
                </h3>
                <p>{t('Your generated images will appear here.')}</p>
              </div>
              <p>{t('Start with a description. Give your ideas a shape.')}</p>
            </div>
          )}
        </div>
      </div>

      <div className='studio-inspiration @container/inspiration pt-3 sm:pt-4'>
        <div className='mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1'>
          <h3 className='text-sm font-semibold'>{t('A little inspiration')}</h3>
          <span className='studio-caption'>
            {t('Choose a starting point, make it yours.')}
          </span>
        </div>
        <div className='grid grid-cols-1 gap-2 @lg/inspiration:grid-cols-3'>
          {inspirations.map((item) => (
            <Button
              key={item.title}
              variant='outline'
              className='h-auto min-h-11 min-w-0 justify-start gap-2 overflow-hidden p-1 text-left whitespace-normal @lg/inspiration:flex-col @lg/inspiration:items-stretch'
              onClick={() => props.onInspiration(item.prompt)}
            >
              <img
                src={item.image}
                alt=''
                loading='lazy'
                decoding='async'
                width={576}
                height={384}
                className='aspect-3/2 h-auto w-16 shrink-0 rounded-sm object-cover @lg/inspiration:w-full'
              />
              <span className='flex min-w-0 flex-1 items-center justify-between gap-2 px-1.5 py-1 text-xs leading-relaxed wrap-anywhere'>
                {item.title}
                <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden='true' />
              </span>
            </Button>
          ))}
        </div>
      </div>
      <Dialog
        open={expanded && !!props.reference}
        onOpenChange={setExpanded}
        title={t('Reference preview')}
        description={props.reference?.file.name}
        contentClassName='studio-preview-dialog sm:max-w-4xl'
        descriptionClassName='wrap-anywhere'
      >
        {props.reference && (
          <img
            src={props.reference.url}
            alt={t('Reference image')}
            className='studio-preview-image w-full object-contain'
          />
        )}
      </Dialog>
    </section>
  )
}
