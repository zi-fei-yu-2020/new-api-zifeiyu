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
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import gatewayStillSmall from '@/assets/gateway-still-small.webp'
import gatewayStill from '@/assets/gateway-still.webp'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { HeroTerminalDemo } from '../hero-terminal-demo'

export function Hero(props: { isAuthenticated?: boolean; className?: string }) {
  const { t } = useTranslation()
  return (
    <section
      aria-labelledby='gateway-title'
      className={cn(
        'px-4 pt-4 pb-10 sm:px-6 sm:pt-6 lg:px-8 lg:pb-16',
        props.className
      )}
    >
      <div className='mx-auto grid max-w-7xl gap-7 sm:gap-10'>
        <div className='gateway-cover grid min-w-0 overflow-hidden rounded-2xl md:grid-cols-2'>
          <div className='flex min-w-0 flex-col items-start justify-center px-5 pt-8 pb-5 sm:px-8 sm:py-8 lg:px-12 lg:py-12'>
            <h1
              id='gateway-title'
              className='max-w-[15ch] text-[clamp(2.4rem,5vw,4.65rem)] leading-[1.04] font-semibold tracking-[-0.05em] text-balance wrap-anywhere whitespace-pre-line'
            >
              {t('One gateway for your AI models')}
            </h1>
            <p className='text-muted-foreground mt-4 max-w-[38ch] text-base leading-relaxed text-pretty sm:mt-5 sm:text-lg'>
              {t(
                'Connect providers, manage API keys, and track usage in one place.'
              )}
            </p>
            <div className='mt-6 flex max-w-full flex-wrap items-center gap-2 sm:mt-8 sm:gap-3'>
              <Link
                to={props.isAuthenticated ? '/dashboard' : '/sign-up'}
                className={cn(
                  buttonVariants({ size: 'lg' }),
                  'h-auto min-h-11 max-w-full px-5 py-2 whitespace-normal'
                )}
              >
                {props.isAuthenticated
                  ? t('Go to Dashboard')
                  : t('Get Started')}
                <ArrowRight
                  data-icon='inline-end'
                  aria-hidden='true'
                  className='size-4 rtl:rotate-180'
                />
              </Link>
              <Link
                to='/pricing'
                className={cn(
                  buttonVariants({ size: 'lg', variant: 'outline' }),
                  'h-auto min-h-11 max-w-full px-4 py-2 whitespace-normal'
                )}
              >
                {t('View Pricing')}
              </Link>
            </div>
          </div>
          <div className='gateway-cover-art relative aspect-3/2 w-full min-w-0 self-center overflow-hidden'>
            <img
              src={gatewayStill}
              srcSet={`${gatewayStillSmall} 768w, ${gatewayStill} 1536w`}
              sizes='(min-width: 84rem) 40rem, (min-width: 64rem) calc(50vw - 2rem), (min-width: 48rem) calc(50vw - 1.5rem), (min-width: 40rem) calc(100vw - 3rem), calc(100vw - 2rem)'
              alt=''
              width={1536}
              height={1024}
              fetchPriority='high'
              decoding='async'
              className='absolute inset-0 size-full object-contain object-center'
            />
          </div>
        </div>

        <HeroTerminalDemo heading={t('API examples')} />
      </div>
    </section>
  )
}
