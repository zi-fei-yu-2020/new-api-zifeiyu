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
import { useQuery } from '@tanstack/react-query'
import { Construction } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { PublicLayout } from '@/components/layout'
import { RichContent } from '@/components/rich-content'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { IconBadge } from '@/components/ui/icon-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { isHttpUrl, isLikelyHtml } from '@/lib/content-format'
import { requireServerSuccess } from '@/lib/server-error-message'

import { getAboutContent } from './api'

function EmptyAboutState() {
  const { t } = useTranslation()
  const currentYear = new Date().getFullYear()

  return (
    <div className='grid gap-5 text-start wrap-anywhere sm:gap-7'>
      <div className='grid gap-3'>
        <IconBadge tone='info' size='lg'>
          <Construction />
        </IconBadge>
        <h2 className='text-xl leading-tight font-semibold tracking-tight sm:text-2xl'>
          {t('No About Content Set')}
        </h2>
        <p className='text-muted-foreground max-w-[62ch] text-sm leading-relaxed'>
          {t(
            'The administrator has not configured any about content yet. You can set it in the settings page, supporting HTML or URL.'
          )}
        </p>
      </div>
      <div className='border-border grid gap-3 border-t pt-4 text-sm leading-relaxed sm:pt-5'>
        <p>
          {t('New API Project Repository:')}{' '}
          <a
            href='https://github.com/QuantumNous/new-api'
            target='_blank'
            rel='noopener noreferrer'
            className='text-foreground decoration-primary hover:decoration-foreground underline underline-offset-4'
          >
            {t('https://github.com/QuantumNous/new-api')}
          </a>
        </p>
        <p className='text-muted-foreground'>
          <a
            href='https://github.com/QuantumNous/new-api'
            target='_blank'
            rel='noopener noreferrer'
            className='text-foreground decoration-primary hover:decoration-foreground underline underline-offset-4'
          >
            {t('NewAPI')}
          </a>{' '}
          © {currentYear}{' '}
          <a
            href='https://github.com/QuantumNous'
            target='_blank'
            rel='noopener noreferrer'
            className='text-foreground decoration-primary hover:decoration-foreground underline underline-offset-4'
          >
            {t('QuantumNous')}
          </a>{' '}
          {t('| Based on')}{' '}
          <a
            href='https://github.com/songquanpeng/one-api'
            target='_blank'
            rel='noopener noreferrer'
            className='text-foreground decoration-primary hover:decoration-foreground underline underline-offset-4'
          >
            {t('One API')}
          </a>{' '}
          © 2023{' '}
          <a
            href='https://github.com/songquanpeng'
            target='_blank'
            rel='noopener noreferrer'
            className='text-foreground decoration-primary hover:decoration-foreground underline underline-offset-4'
          >
            {t('JustSong')}
          </a>
        </p>
        <p className='text-muted-foreground'>
          {t('This project must be used in compliance with the')}{' '}
          <a
            href='https://github.com/QuantumNous/new-api/blob/main/LICENSE'
            target='_blank'
            rel='noopener noreferrer'
            className='text-foreground decoration-primary hover:decoration-foreground underline underline-offset-4'
          >
            {t('AGPL v3.0 License')}
          </a>
          .
        </p>
      </div>
    </div>
  )
}

export function About() {
  const { t } = useTranslation()
  const { data, isLoading } = useQuery({
    queryKey: ['about-content'],
    queryFn: async () => requireServerSuccess(await getAboutContent()),
  })

  const rawContent = data?.data?.trim() ?? ''
  const hasContent = rawContent.length > 0
  const isUrl = hasContent && isHttpUrl(rawContent)
  const contentIsHtml = hasContent && isLikelyHtml(rawContent)

  let content: ReactNode
  if (isLoading) {
    content = (
      <div className='space-y-4'>
        <Skeleton className='h-8 w-[45%]' />
        <Skeleton className='h-4 w-full' />
        <Skeleton className='h-4 w-[90%]' />
        <Skeleton className='h-4 w-[80%]' />
      </div>
    )
  } else if (!hasContent) {
    content = <EmptyAboutState />
  } else if (isUrl) {
    content = (
      <iframe
        src={rawContent}
        className='block h-[calc(100dvh-14rem)] min-h-80 w-full rounded-lg border-0'
        title={t('About')}
        sandbox='allow-forms allow-popups allow-popups-to-escape-sandbox allow-scripts'
      />
    )
  } else {
    content = (
      <RichContent
        mode={contentIsHtml ? 'html' : 'markdown'}
        htmlVariant='article'
        content={rawContent}
        className='prose-neutral max-w-none'
      />
    )
  }

  return (
    <PublicLayout>
      <Card
        data-card-hover='false'
        className='mx-auto max-w-4xl min-w-0 gap-0 rounded-2xl py-0'
      >
        <CardHeader className='border-border rounded-none border-b px-4 py-5 sm:px-8 sm:py-7 sm:!pb-7'>
          <h1 className='text-foreground text-3xl leading-tight font-semibold tracking-tight text-balance wrap-anywhere sm:text-4xl'>
            {t('About')}
          </h1>
        </CardHeader>
        <CardContent className='min-w-0 px-4 py-5 sm:px-8 sm:py-7'>
          {content}
        </CardContent>
      </Card>
    </PublicLayout>
  )
}
