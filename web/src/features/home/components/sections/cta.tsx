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

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface CTAProps {
  className?: string
  isAuthenticated?: boolean
}

export function CTA(props: CTAProps) {
  const { t } = useTranslation()

  if (props.isAuthenticated) {
    return null
  }

  return (
    <section
      className={cn('px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8', props.className)}
    >
      <div className='gateway-invitation mx-auto grid max-w-7xl items-center gap-7 rounded-2xl px-5 py-7 sm:p-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10 lg:px-12'>
        <div className='grid min-w-0 gap-3'>
          <h2 className='max-w-[23ch] text-[length:clamp(1.75rem,3vw,2.9rem)] leading-tight font-semibold tracking-tight text-balance wrap-anywhere'>
            {t('Ready to simplify')} {t('your AI integration?')}
          </h2>
          <p className='max-w-xl text-sm leading-relaxed opacity-85 sm:text-base'>
            {t(
              'Deploy your own gateway and start routing requests through your configured upstream services.'
            )}
          </p>
        </div>
        <div className='flex flex-wrap gap-2.5 lg:justify-end'>
          <Link
            to='/sign-up'
            className={cn(
              buttonVariants(),
              'bg-card text-foreground hover:bg-card/90 hover:text-foreground h-auto min-h-11 max-w-full px-5 py-2 text-center whitespace-normal'
            )}
          >
            {t('Get Started')}
          </Link>
          <Link
            to='/pricing'
            className={cn(
              buttonVariants({ variant: 'ghost' }),
              'h-auto min-h-11 max-w-full px-4 py-2 text-center text-inherit whitespace-normal hover:bg-white/10 hover:text-inherit'
            )}
          >
            {t('View Pricing')}
          </Link>
        </div>
      </div>
    </section>
  )
}
