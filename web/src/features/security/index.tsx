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
import { Link2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout/components/section-page-layout'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { TitledCard } from '@/components/ui/titled-card'
import { AccountSectionLinks } from '@/features/profile/components/account-section-links'
import { useProfile } from '@/features/profile/hooks/use-profile'

import { AccessTokensCard } from './components/access-tokens-card'
import { AccountActionCard } from './components/account-action-card'
import { AccountBindings } from './components/account-bindings'
import { LoginSessionsCard } from './components/login-sessions-card'
import { PasskeyCard } from './components/passkey-card'
import { PrivacyCard } from './components/privacy-card'
import { TwoFACard } from './components/two-fa-card'

export function Security() {
  const { t } = useTranslation()
  const { profile, loading, refreshProfile, fetchProfile } = useProfile()

  let content: ReactNode
  if (loading) {
    content = (
      <div role='status' aria-label={t('Loading...')} className='space-y-4'>
        <Skeleton className='h-28 w-full' />
        <Skeleton className='h-52 w-full' />
        <Skeleton className='h-52 w-full' />
      </div>
    )
  } else if (!profile) {
    content = (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t('Failed to load profile')}</EmptyTitle>
          <EmptyDescription>
            {t('Refresh the list and try again.')}
          </EmptyDescription>
        </EmptyHeader>
        <Button
          type='button'
          variant='outline'
          onClick={() => void fetchProfile()}
        >
          {t('Retry')}
        </Button>
      </Empty>
    )
  } else {
    const sections = [
      {
        id: 'security-authentication',
        title: t('Login & Authentication'),
        content: (
          <>
            <AccountActionCard
              action='password'
              username={profile.username}
              hasPassword={profile.has_password}
              onUpdate={refreshProfile}
            />
            <TitledCard
              title={t('Account Bindings')}
              icon={<Link2 className='size-4' />}
              headerClassName='px-3 py-2.5 !pb-2.5 sm:px-4 sm:py-2.5 sm:!pb-2.5'
              contentClassName='px-3 py-0 sm:px-4 sm:py-0'
              titleClassName='text-sm sm:text-sm'
              iconClassName='size-7 sm:size-7'
              disableHoverEffect
            >
              <AccountBindings profile={profile} onUpdate={refreshProfile} />
            </TitledCard>
          </>
        ),
      },
      {
        id: 'security-verification',
        title: t('Security verification'),
        content: (
          <div className='grid min-w-0 items-start gap-3 @5xl/account-page:grid-cols-2'>
            <PasskeyCard loading={loading} />
            <TwoFACard loading={loading} />
          </div>
        ),
      },
      {
        id: 'security-access',
        title: t('Sessions & Access'),
        content: (
          <>
            <LoginSessionsCard />
            <AccessTokensCard />
          </>
        ),
      },
      {
        id: 'security-privacy',
        title: t('Privacy'),
        content: <PrivacyCard profile={profile} onUpdate={refreshProfile} />,
      },
      {
        id: 'security-account',
        title: t('Account Actions'),
        content: (
          <AccountActionCard action='delete' username={profile.username} />
        ),
      },
    ]

    content = (
      <div className='grid min-w-0 items-start gap-4 @4xl/account-page:grid-cols-[12rem_minmax(0,1fr)] @4xl/account-page:gap-7'>
        <AccountSectionLinks
          label={t('Security & Access')}
          sections={sections}
        />
        <div className='divide-border min-w-0 divide-y'>
          {sections.map((section) => (
            <section
              key={section.id}
              aria-labelledby={section.id}
              className='grid min-w-0 gap-3 py-5 first:pt-0 sm:gap-4 sm:py-6'
            >
              <h3
                id={section.id}
                tabIndex={-1}
                className='outline-ring text-foreground min-w-0 scroll-mt-4 rounded-sm px-1 text-lg leading-snug font-semibold tracking-tight wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-xl'
              >
                {section.title}
              </h3>
              <div className='grid min-w-0 gap-3'>{section.content}</div>
            </section>
          ))}
        </div>
      </div>
    )
  }

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>
        {t('Security & Access')}
      </SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className='@container/account-page mx-auto w-full max-w-6xl'>
          {content}
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
