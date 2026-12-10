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
import { Copy, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'

interface PromptDialogProps {
  prompt: string
  promptEn?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger?: React.ReactElement
}

export function PromptDialog({
  prompt,
  promptEn,
  open,
  onOpenChange,
  trigger,
}: PromptDialogProps) {
  const { t } = useTranslation()
  const { copiedText, copyToClipboard } = useCopyToClipboard({ notify: false })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      trigger={trigger}
      title={t('Prompt Details')}
      description={t('View the complete prompt and its English translation')}
      contentClassName='min-w-0 max-sm:max-w-[calc(100vw-1.5rem)] sm:max-w-xl'
      contentHeight='auto'
      bodyClassName='space-y-4'
    >
      <div className='grid min-w-0 gap-4'>
        {/* Original Prompt */}
        <div className='space-y-2'>
          <Label className='text-sm font-semibold'>{t('Prompt')}</Label>
          <div className='border-border bg-secondary/30 relative rounded-lg border p-3'>
            <Button
              variant='ghost'
              size='sm'
              className='absolute top-2 right-2 h-8 w-8 p-0'
              onClick={() => copyToClipboard(prompt)}
              title={t('Copy to clipboard')}
            >
              {copiedText === prompt ? (
                <Check className='text-success size-4' />
              ) : (
                <Copy className='size-4' />
              )}
            </Button>
            <p className='pr-10 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap'>
              {prompt || '-'}
            </p>
          </div>
        </div>

        {/* English Prompt */}
        {promptEn && (
          <div className='space-y-2'>
            <Label className='text-sm font-semibold'>{t('Prompt (EN)')}</Label>
            <div className='border-border bg-muted/35 relative rounded-lg border p-3'>
              <Button
                variant='ghost'
                size='sm'
                className='absolute top-2 right-2 h-8 w-8 p-0'
                onClick={() => copyToClipboard(promptEn)}
                title={t('Copy to clipboard')}
              >
                {copiedText === promptEn ? (
                  <Check className='text-success size-4' />
                ) : (
                  <Copy className='size-4' />
                )}
              </Button>
              <p className='pr-10 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap'>
                {promptEn}
              </p>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  )
}
