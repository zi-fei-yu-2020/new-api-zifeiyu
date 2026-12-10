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
import { FileWarning } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { PublicLayout } from '@/components/layout'
import { RichContent } from '@/components/rich-content'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { IconBadge } from '@/components/ui/icon-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { isHttpUrl, isLikelyHtml } from '@/lib/content-format'
import { cn } from '@/lib/utils'

import type { LegalDocumentResponse } from './types'

type LegalDocumentProps = {
  title: string
  queryKey: string
  fetchDocument: () => Promise<LegalDocumentResponse>
  emptyMessage: string
}

export function LegalDocument({
  title,
  queryKey,
  fetchDocument,
  emptyMessage,
}: LegalDocumentProps) {
  const { t } = useTranslation()
  const { data, isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: fetchDocument,
    staleTime: 10 * 60 * 1000,
  })

  const rawContent = data?.data?.trim() ?? ''
  const hasContent = rawContent.length > 0
  const isUrl = hasContent && isHttpUrl(rawContent)
  const contentIsHtml = hasContent && isLikelyHtml(rawContent)
  const success = data?.success ?? false

  if (!isLoading && success && hasContent && !isUrl && contentIsHtml) {
    return (
      <PublicLayout showMainContainer={false}>
        <RichContent mode='html' htmlVariant='isolated' content={rawContent} />
      </PublicLayout>
    )
  }

  let content: ReactNode
  if (isLoading) {
    content = (
      <div className='grid gap-3'>
        <Skeleton className='h-4 w-full' />
        <Skeleton className='h-4 w-[90%]' />
        <Skeleton className='h-4 w-[80%]' />
      </div>
    )
  } else if (!success || !hasContent) {
    content = (
      <div className='flex items-start gap-3'>
        <IconBadge tone='info' size='lg'>
          <FileWarning />
        </IconBadge>
        <p className='text-muted-foreground min-w-0 pt-1 text-sm leading-relaxed wrap-anywhere sm:text-base'>
          {data?.message || emptyMessage}
        </p>
      </div>
    )
  } else if (isUrl) {
    content = (
      <div className='grid min-w-0 gap-4 sm:gap-5'>
        <p className='text-muted-foreground text-sm leading-relaxed sm:text-base'>
          {t(
            'The administrator configured an external link for this document.'
          )}
        </p>
        <a
          href={rawContent}
          target='_blank'
          rel='noopener noreferrer'
          className={cn(
            buttonVariants(),
            'h-auto min-h-11 w-full max-w-full px-4 py-2 text-center wrap-anywhere whitespace-normal sm:w-fit'
          )}
        >
          {t('View document')}
        </a>
      </div>
    )
  } else {
    content = (
      <article className='min-w-0'>
        <RichContent
          mode='markdown'
          content={rawContent}
          className='prose-neutral max-w-none'
        />
      </article>
    )
  }

  return (
    <PublicLayout>
      <Card
        data-card-hover='false'
        className='mx-auto max-w-4xl min-w-0 gap-0 rounded-2xl py-0 [[data-theme-preset=anthropic]_&]:[--primary-foreground:var(--foreground)] [[data-theme-preset=anthropic]_&]:[--ring:var(--foreground)]'
      >
        <CardHeader className='border-border rounded-none border-b px-4 py-5 sm:px-8 sm:py-7 sm:!pb-7'>
          {isLoading ? (
            <Skeleton className='h-8 w-36 max-w-full' />
          ) : (
            <h1 className='text-foreground text-3xl leading-tight font-semibold tracking-tight text-balance wrap-anywhere sm:text-4xl'>
              {title}
            </h1>
          )}
        </CardHeader>
        <CardContent className='min-w-0 px-4 py-5 sm:px-8 sm:py-7'>
          {content}
        </CardContent>
      </Card>
    </PublicLayout>
  )
}
