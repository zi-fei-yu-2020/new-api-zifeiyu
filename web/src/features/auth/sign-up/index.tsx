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

import { useStatus } from '@/hooks/use-status'
import { useSystemConfig } from '@/hooks/use-system-config'

import { AuthLayout } from '../auth-layout'
import { TermsFooter } from '../components/terms-footer'
import { SignUpForm } from './components/sign-up-form'

export function SignUp() {
  const { t } = useTranslation()
  const { status } = useStatus()
  const { systemName } = useSystemConfig()

  return (
    <AuthLayout>
      <div className='grid min-w-0 gap-5 sm:gap-6'>
        <div className='grid gap-2'>
          <h1 className='text-3xl leading-tight font-semibold tracking-tight text-balance wrap-anywhere sm:text-4xl'>
            {t('Create Account')}
          </h1>
          <p className='text-muted-foreground max-w-md text-sm leading-relaxed wrap-anywhere sm:text-base'>
            {t('Sign up to start using {{siteName}}', {
              siteName: systemName,
            })}
          </p>
          <p className='text-muted-foreground mt-1 text-sm'>
            {t('Already have an account?')}{' '}
            <Link
              to='/sign-in'
              className='text-foreground decoration-primary font-semibold underline decoration-2 underline-offset-4'
            >
              {t('Sign in')}
            </Link>
          </p>
        </div>

        <SignUpForm />

        <TermsFooter
          variant='sign-up'
          status={status}
          className='text-center'
        />
      </div>
    </AuthLayout>
  )
}
