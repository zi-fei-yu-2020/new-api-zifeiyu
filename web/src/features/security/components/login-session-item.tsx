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
import { LaptopIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useTranslation } from 'react-i18next'

import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { IconBadge } from '@/components/ui/icon-badge'
import { toIntlLocale } from '@/i18n/languages'
import dayjs from '@/lib/dayjs'
import { formatTimestampRelative } from '@/lib/format'
import type { LoginSession } from '@/stores/auth-store'

import { loginMethodLabel, sessionDevice } from './login-session-utils'

interface LoginSessionItemProps {
  session: LoginSession
  onRevoke: (session: LoginSession) => void
}

export function LoginSessionItem({ session, onRevoke }: LoginSessionItemProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const maxTouchPoints =
    session.current && typeof navigator !== 'undefined'
      ? navigator.maxTouchPoints
      : 0

  return (
    <div className='grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 py-3 @md/security-card:grid-cols-[auto_minmax(0,1fr)_fit-content(34%)] @md/security-card:items-center'>
      <IconBadge tone={session.current ? 'info' : 'neutral'} size='lg'>
        <HugeiconsIcon icon={LaptopIcon} strokeWidth={2} />
      </IconBadge>
      <div className='min-w-0'>
        <div className='flex flex-wrap items-center gap-2'>
          <p className='min-w-0 font-medium wrap-anywhere'>
            {sessionDevice(
              session.user_agent,
              t('Unknown device'),
              t('Browser'),
              maxTouchPoints
            )}
          </p>
          {session.current && (
            <StatusBadge
              variant='info'
              showDot
              copyable={false}
              className='h-auto min-h-5 leading-normal wrap-anywhere whitespace-normal'
            >
              {t('Current')}
            </StatusBadge>
          )}
        </div>
        <p className='text-muted-foreground mt-1 text-xs leading-relaxed wrap-anywhere'>
          {t('IP: {{ip}} · Method: {{method}}', {
            ip: session.ip || t('Unknown'),
            method: loginMethodLabel(session.login_method, t),
          })}
        </p>
        <p className='text-muted-foreground mt-0.5 text-xs leading-relaxed wrap-anywhere'>
          {t('Last active {{time}} · Expires {{expires}}', {
            time: formatTimestampRelative(
              session.last_active_at,
              'seconds',
              locale
            ),
            expires: dayjs.unix(session.expires_at).format('YYYY-MM-DD HH:mm'),
          })}
        </p>
      </div>
      <Button
        type='button'
        variant={session.current ? 'outline' : 'ghost'}
        size='sm'
        className='col-start-2 h-auto min-h-11 max-w-full min-w-0 justify-self-start px-3 py-1.5 wrap-anywhere whitespace-normal @md/security-card:col-start-3 @md/security-card:min-h-9'
        onClick={() => onRevoke(session)}
      >
        {session.current ? t('Sign out') : t('Revoke')}
      </Button>
    </div>
  )
}
