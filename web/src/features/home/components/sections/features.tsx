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
import { Code, DollarSign, Gauge, KeyRound, Shield, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

export function Features(props: { className?: string }) {
  const { t } = useTranslation()

  const features = [
    {
      title: t('High Performance'),
      desc: t('Support for high concurrency with automatic load balancing'),
      icon: <Gauge className='size-6' strokeWidth={1.5} />,
    },
    {
      title: t('Secure & Reliable'),
      desc: t(
        'Enterprise-grade security with comprehensive permission management'
      ),
      icon: <Shield className='size-6' strokeWidth={1.5} />,
    },
    {
      title: t('Transparent Billing'),
      desc: t('Pay-as-you-go with real-time usage monitoring'),
      icon: <DollarSign className='size-6' strokeWidth={1.5} />,
    },
    {
      title: t('Team Collaboration'),
      desc: t('Multi-user management with flexible permission allocation'),
      icon: <Users className='size-6' strokeWidth={1.5} />,
    },
    {
      title: t('Developer Friendly'),
      desc: t('Compatible API routes for common AI application workflows'),
      icon: <Code className='size-6' strokeWidth={1.5} />,
    },
    {
      title: t('API Key Management'),
      desc: t('Create, rotate, and scope API keys with permission controls'),
      icon: <KeyRound className='size-6' strokeWidth={1.5} />,
    },
  ]

  return (
    <section
      aria-labelledby='gateway-features'
      className={cn('px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8', props.className)}
    >
      <div className='mx-auto max-w-7xl'>
        <div className='border-border flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2 border-b pb-5'>
          <h2
            id='gateway-features'
            className='text-2xl font-semibold tracking-tight text-balance sm:text-4xl'
          >
            {t('Core Features')}
          </h2>
          <p className='text-muted-foreground text-sm leading-relaxed'>
            {t('Built for developers, designed for scale')}
          </p>
        </div>
        <ul className='grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-12'>
          {features.map((feature) => (
            <li
              key={feature.title}
              className='border-border/75 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 border-b py-5 sm:py-7'
            >
              <span
                aria-hidden='true'
                className='text-muted-foreground mt-0.5 self-start [&_svg]:size-5'
              >
                {feature.icon}
              </span>
              <div className='min-w-0'>
                <h3 className='text-base leading-snug font-semibold wrap-anywhere'>
                  {feature.title}
                </h3>
                <p className='text-muted-foreground mt-1.5 text-sm leading-relaxed wrap-anywhere'>
                  {feature.desc}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
