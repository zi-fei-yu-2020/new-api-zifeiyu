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
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Main } from '@/components/layout'
import { useStatus } from '@/hooks/use-status'
import { useAuthStore } from '@/stores/auth-store'

import { AccountSectionLinks } from './components/account-section-links'
import { CheckinCalendarCard } from './components/checkin-calendar-card'
import { LanguagePreferencesCard } from './components/language-preferences-card'
import { ProfileHeader } from './components/profile-header'
import { ProfileSettingsCard } from './components/profile-settings-card'
import { SidebarModulesCard } from './components/sidebar-modules-card'
import { useProfile } from './hooks'

export function Profile() {
  const { t } = useTranslation()
  const { profile, loading, refreshProfile } = useProfile()
  const { status } = useStatus()
  const permissions = useAuthStore((s) => s.auth.user?.permissions)

  const checkinEnabled = status?.checkin_enabled === true
  const turnstileEnabled = !!(
    status?.turnstile_check && status?.turnstile_site_key
  )
  const turnstileSiteKey = status?.turnstile_site_key || ''
  const canConfigureSidebar = permissions?.sidebar_settings !== false
  // Older cached status payloads lack these fields; the site default is on.
  const quotaRemindEnabled = status?.quota_remind_enabled !== false
  const quotaRemindThreshold = status?.quota_remind_threshold ?? 0
  const preferences = { id: 'profile-preferences', title: t('Preferences') }

  const sections: {
    id: string
    title: string
    content: ReactNode
    hidden?: boolean
  }[] = [
    {
      id: 'profile-identity',
      title: t('Account Info'),
      content: <ProfileHeader profile={profile} loading={loading} />,
      hidden: !loading && !profile,
    },
    {
      id: 'profile-language',
      title: t('Language Preferences'),
      content: (
        <LanguagePreferencesCard
          profile={profile}
          onProfileUpdate={refreshProfile}
        />
      ),
    },
    {
      id: 'profile-notifications',
      title: t('Notifications'),
      content: (
        <ProfileSettingsCard
          profile={profile}
          loading={loading}
          onProfileUpdate={refreshProfile}
          preferencesHeadingId={preferences.id}
          quotaRemindEnabled={quotaRemindEnabled}
          quotaRemindThreshold={quotaRemindThreshold}
        />
      ),
    },
  ]
  if (canConfigureSidebar) {
    sections.push({
      id: 'profile-sidebar',
      title: t('Sidebar Personal Settings'),
      content: <SidebarModulesCard />,
      hidden: !status,
    })
  }
  if (checkinEnabled) {
    sections.push({
      id: 'profile-checkin',
      title: t('Daily Check-in'),
      content: (
        <CheckinCalendarCard
          checkinEnabled={checkinEnabled}
          turnstileEnabled={turnstileEnabled}
          turnstileSiteKey={turnstileSiteKey}
        />
      ),
    })
  }
  const outline = sections
    .filter((section) => !section.hidden)
    .flatMap((section) =>
      section.id === 'profile-notifications' && !loading
        ? [section, preferences]
        : [section]
    )

  return (
    <Main>
      <div className='min-h-0 flex-1 overflow-auto px-3 py-4 sm:px-5 sm:py-6'>
        <div className='@container/account-page mx-auto w-full max-w-7xl'>
          <div className='grid min-w-0 items-start gap-4 @xl/account-page:grid-cols-[12rem_minmax(0,1fr)] @xl/account-page:gap-7'>
            <AccountSectionLinks label={t('Profile')} sections={outline} />
            <div className='grid min-w-0 gap-5 pb-5 sm:gap-7'>
              {sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-label={section.title}
                  tabIndex={-1}
                  hidden={section.hidden}
                  className='outline-ring min-w-0 scroll-mt-4 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2'
                >
                  {section.content}
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Main>
  )
}
