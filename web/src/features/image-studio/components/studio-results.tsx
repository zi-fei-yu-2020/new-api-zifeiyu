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
  Download,
  Expand,
  ExternalLink,
  Loader2,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Dialog } from '@/components/dialog'
import { StatusBadge } from '@/components/status-badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { IconBadge } from '@/components/ui/icon-badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { handleServerError } from '@/lib/handle-server-error'
import { getServerErrorMessage } from '@/lib/server-error-message'

import { StudioResponseError } from '../response-error'
import type { StudioImage } from '../types'

type StudioResultsProps = {
  images: StudioImage[]
  generating: boolean
  error: Error | null
}

export function StudioResults(props: StudioResultsProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState<StudioImage | null>(null)
  const [downloading, setDownloading] = useState<number | null>(null)
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set())
  const diagnostic =
    props.error instanceof StudioResponseError ? props.error : null
  let errorMessage = props.error
    ? getServerErrorMessage(props.error, t('Image generation failed.'))
    : ''
  switch (diagnostic?.kind) {
    case 'refused':
      errorMessage = t(
        "The model declined or blocked image generation. Review its reply and adjust your request to comply with the provider's requirements."
      )
      break
    case 'text-only':
      errorMessage = t(
        'The model returned text instead of an image. Read its reply below; this alone does not indicate a content-policy violation.'
      )
      break
    case 'unreadable-image':
      errorMessage = t(
        'Image data was returned, but its format could not be read. Ask the administrator to check the upstream response format.'
      )
      break
    case 'incomplete':
      errorMessage = t(
        'The response reached its output limit before a usable image was returned. Ask the administrator to check the generation limits.'
      )
      break
    case 'empty':
      errorMessage = t(
        'The model returned no image or explanation. The cause is unknown; ask the administrator to inspect this request.'
      )
      break
    case 'invalid-response':
      errorMessage = t(
        'The server returned an unexpected response format. Ask the administrator to check the channel and generation protocol.'
      )
      break
  }

  async function download(image: StudioImage, index: number) {
    try {
      setDownloading(index)
      // Never send dashboard credentials to an upstream image host.
      const response = await fetch(image.src, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      if (!response.ok) {
        throw new Error(
          t(
            'Could not download this image. Open the original image to save it.'
          )
        )
      }
      const blob = await response.blob()
      if (!/^image\/(png|jpeg|webp|gif)$/.test(blob.type)) {
        throw new Error(t('The downloaded file is not a supported image.'))
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `image-${index + 1}.${blob.type.split('/')[1]}`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      handleServerError(
        new Error(
          t(
            'Could not download this image. Open the original image to save it.'
          )
        )
      )
    } finally {
      setDownloading(null)
    }
  }

  return (
    <section
      aria-label={t('Generated images')}
      className='studio-result @container/results min-w-0'
    >
      <h2 className='mb-2 flex min-h-10 items-center text-base font-semibold'>
        {t('Generated images')}
      </h2>
      {props.generating && (
        <div
          role='status'
          className='border-info/30 bg-info/8 mb-4 flex items-start gap-3 rounded-lg border p-3 text-sm'
        >
          <IconBadge tone='info' size='sm'>
            <Loader2 className='animate-spin motion-reduce:animate-none' />
          </IconBadge>
          <div>
            <p className='font-semibold'>{t('Generating images…')}</p>
            <p className='text-muted-foreground mt-1 text-sm/relaxed'>
              {t('This may take several minutes. Please do not submit again.')}
            </p>
          </div>
        </div>
      )}
      {props.error && (
        <Alert className='border-destructive/30 mb-4 min-w-0 p-3 sm:p-4'>
          <AlertTitle className='text-destructive'>
            {t('Image generation failed.')}
          </AlertTitle>
          <AlertDescription className='text-muted-foreground min-w-0 space-y-3 leading-relaxed'>
            <p className='[overflow-wrap:anywhere]'>{errorMessage}</p>
            {diagnostic?.reply && (
              <div className='border-border min-w-0 border-t pt-3'>
                <p className='text-foreground text-xs font-medium'>
                  {t('Model reply (excerpt)')}
                </p>
                <ScrollArea
                  role='region'
                  aria-label={t('Model reply (excerpt)')}
                  className='min-w-0 [&_[data-slot=scroll-area-viewport]]:max-h-60'
                >
                  <p className='text-card-foreground pr-3 [overflow-wrap:anywhere] whitespace-pre-wrap'>
                    {diagnostic.reply}
                  </p>
                </ScrollArea>
              </div>
            )}
            {diagnostic?.requestId && (
              <div className='border-border flex min-w-0 items-center gap-2 border-t pt-3'>
                <div className='min-w-0 flex-1'>
                  <span className='text-xs'>{t('Request ID')}</span>
                  <p className='text-card-foreground font-mono text-sm [overflow-wrap:anywhere]'>
                    {diagnostic.requestId}
                  </p>
                </div>
                <CopyButton
                  value={diagnostic.requestId}
                  aria-label={t('Copy request ID')}
                  className='size-11'
                />
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}
      <div className='grid min-w-0 items-start gap-3 @lg/results:grid-cols-2'>
        {props.images.map((image, index) => (
          <article
            key={image.src}
            className={
              props.images.length === 1
                ? 'studio-output @lg/results:col-span-2'
                : 'studio-output'
            }
          >
            <div className='studio-output-preview'>
              {failedImages.has(image.src) ? (
                <p className='flex items-center gap-2 p-6 text-sm'>
                  <TriangleAlert
                    className='text-warning size-4 shrink-0'
                    aria-hidden='true'
                  />
                  {t(
                    'Image preview unavailable. Try opening the original image.'
                  )}
                </p>
              ) : (
                <img
                  src={image.src}
                  alt={t('Generated image {{number}}', { number: index + 1 })}
                  className='max-h-[65dvh] w-full rounded-[inherit] object-contain'
                  referrerPolicy='no-referrer'
                  onError={() =>
                    setFailedImages((previous) =>
                      new Set(previous).add(image.src)
                    )
                  }
                />
              )}
            </div>
            <div className='border-border flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t px-3 py-1.5'>
              <StatusBadge
                variant={failedImages.has(image.src) ? 'neutral' : 'success'}
                showDot={!failedImages.has(image.src)}
                copyable={false}
                type='text'
                size='lg'
                className='leading-normal whitespace-normal'
              >
                {t('Generated image {{number}}', { number: index + 1 })}
              </StatusBadge>
              <div className='ms-auto flex max-w-full flex-wrap justify-end gap-1'>
                <Button
                  variant='ghost'
                  className='size-11'
                  aria-label={t('Enlarge image')}
                  onClick={() => setExpanded(image)}
                >
                  <Expand size={16} aria-hidden='true' />
                </Button>
                <Button
                  variant='ghost'
                  className='size-11'
                  aria-label={t('Download image')}
                  disabled={downloading !== null}
                  onClick={() => {
                    void download(image, index)
                  }}
                >
                  <Download size={16} aria-hidden='true' />
                </Button>
                {/^https?:/i.test(image.src) && (
                  <Button
                    variant='ghost'
                    className='size-11'
                    aria-label={t('Open original image')}
                    render={
                      <a
                        href={image.src}
                        target='_blank'
                        rel='noopener noreferrer'
                      />
                    }
                  >
                    <ExternalLink size={16} aria-hidden='true' />
                  </Button>
                )}
              </div>
            </div>
            {image.revisedPrompt && (
              <p className='border-border text-card-foreground border-t px-3 py-2.5 text-sm/relaxed wrap-anywhere'>
                {image.revisedPrompt}
              </p>
            )}
          </article>
        ))}
      </div>
      <Dialog
        open={!!expanded}
        onOpenChange={(open) => {
          if (!open) setExpanded(null)
        }}
        title={t('Generated images')}
        contentClassName='studio-preview-dialog sm:max-w-5xl'
      >
        {expanded && (
          <img
            src={expanded.src}
            alt={t('Generated images')}
            referrerPolicy='no-referrer'
            className='studio-preview-image w-full object-contain'
          />
        )}
      </Dialog>
    </section>
  )
}
