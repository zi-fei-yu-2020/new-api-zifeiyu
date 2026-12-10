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
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'
import { cn } from '@/lib/utils'

type AuthLayoutProps = {
  children: React.ReactNode
  desktopArtwork?: string
}

export function AuthLayout(props: AuthLayoutProps) {
  const { t } = useTranslation()
  const { systemName, logo, loading } = useSystemConfig()

  return (
    <div className='bg-background text-foreground flex min-h-svh flex-col px-2 py-4 sm:px-8 sm:py-6 [[data-theme-preset=anthropic]_&]:[--primary-foreground:var(--foreground)] [[data-theme-preset=anthropic]_&]:[--ring:var(--foreground)]'>
      <div
        className={cn(
          'mx-auto flex w-full max-w-md flex-1 flex-col',
          props.desktopArtwork && 'lg:max-w-6xl'
        )}
      >
        <header className='border-border border-b px-2 pb-3 sm:px-0 sm:pb-4'>
          <Link
            to='/'
            className='focus-visible:outline-ring flex w-fit max-w-full items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4'
          >
            <div className='border-border bg-card flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border p-1'>
              {loading ? (
                <Skeleton className='size-full' />
              ) : (
                <img
                  src={logo}
                  alt={t('Logo')}
                  className='size-full object-contain'
                />
              )}
            </div>
            {loading ? (
              <Skeleton className='h-5 w-28 max-w-full' />
            ) : (
              <span className='min-w-0 text-base leading-tight font-semibold tracking-tight wrap-anywhere'>
                {systemName}
              </span>
            )}
          </Link>
        </header>

        <main
          className={cn(
            'grid min-w-0 flex-1 content-start py-4 sm:content-center sm:py-8',
            props.desktopArtwork &&
              'lg:grid-cols-[minmax(0,1fr)_minmax(23rem,30rem)] lg:items-center lg:gap-8 xl:gap-12'
          )}
        >
          {props.desktopArtwork && (
            <picture className='border-border bg-card relative hidden aspect-[5/4] min-w-0 overflow-hidden rounded-2xl border lg:block'>
              <source
                media='(min-width: 64rem)'
                srcSet={props.desktopArtwork}
              />
              <img alt='' className='absolute inset-0 size-full object-cover' />
            </picture>
          )}
          <Card
            data-card-hover='false'
            className='mx-auto w-full min-w-0 rounded-2xl px-3 py-5 text-base sm:p-7 lg:p-8'
          >
            {props.children}
          </Card>
        </main>

        <footer className='border-border text-muted-foreground border-t px-2 pt-3 text-xs leading-relaxed wrap-anywhere sm:px-0 sm:pt-4'>
          &copy; {new Date().getFullYear()} {systemName}.{' '}
          {t('All rights reserved')}
        </footer>
      </div>
    </div>
  )
}
