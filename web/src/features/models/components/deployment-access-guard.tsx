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
import { useNavigate } from '@tanstack/react-router'
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  Server,
  Settings,
  WifiOff,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { IconBadge } from '@/components/ui/icon-badge'
import { cn } from '@/lib/utils'

type LoadingPhase = 'idle' | 'settings' | 'connection' | 'done'
type StepStatus = 'pending' | 'loading' | 'done'

function getSettingsStatus(phase: LoadingPhase): StepStatus {
  if (phase === 'settings') return 'loading'
  if (phase === 'connection' || phase === 'done') return 'done'
  return 'pending'
}

function getConnectionStatus(
  phase: LoadingPhase,
  connectionOk: boolean | null
): StepStatus {
  if (phase === 'connection') return 'loading'
  if (phase === 'done' && connectionOk) return 'done'
  return 'pending'
}

interface DeploymentAccessGuardProps {
  children: ReactNode
  loading: boolean
  loadingPhase?: LoadingPhase
  isEnabled: boolean
  connectionLoading: boolean
  connectionOk: boolean | null
  connectionError: string | null
  onRetry: () => void
}

function LoadingStep({
  label,
  status,
}: {
  label: string
  status: 'pending' | 'loading' | 'done'
}) {
  return (
    <li className='flex min-w-0 items-center gap-2.5 px-3 py-2'>
      {status === 'loading' && (
        <Loader2
          aria-hidden='true'
          className='text-primary size-4 shrink-0 motion-safe:animate-spin'
        />
      )}
      {status === 'done' && (
        <CheckCircle2
          aria-hidden='true'
          className='text-success size-4 shrink-0'
        />
      )}
      {status === 'pending' && (
        <Circle
          aria-hidden='true'
          className='text-muted-foreground size-4 shrink-0'
        />
      )}
      <span
        className={cn(
          'text-sm wrap-anywhere',
          status === 'loading' && 'text-foreground font-medium',
          status !== 'loading' && 'text-muted-foreground'
        )}
      >
        {label}
      </span>
    </li>
  )
}

export function DeploymentAccessGuard({
  children,
  loading,
  loadingPhase = 'settings',
  isEnabled,
  connectionLoading,
  connectionOk,
  connectionError,
  onRetry,
}: DeploymentAccessGuardProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const handleGoToSettings = () => {
    navigate({
      to: '/system-settings/models/$section',
      params: { section: 'model-deployment' },
    })
  }

  // Combined loading state with step indicator
  if (loading || connectionLoading) {
    const settingsStatus = getSettingsStatus(loadingPhase)
    const connectionStatus = getConnectionStatus(loadingPhase, connectionOk)

    return (
      <div className='h-full overflow-auto'>
        <div
          role='status'
          className='bg-card flex w-full max-w-lg flex-wrap items-start gap-3 rounded-xl border p-3 sm:p-4'
        >
          <IconBadge tone='chart-1' size='title'>
            <Server />
          </IconBadge>
          <ol className='border-border min-w-0 flex-1 divide-y rounded-lg border'>
            <LoadingStep
              label={t('Loading configuration')}
              status={settingsStatus}
            />
            <LoadingStep
              label={t('Checking connection')}
              status={connectionStatus}
            />
          </ol>
        </div>
      </div>
    )
  }

  // Disabled state
  if (!isEnabled) {
    return (
      <div className='h-full overflow-auto'>
        <section className='bg-card flex max-w-2xl min-w-0 flex-col gap-3 rounded-xl border p-3.5 sm:p-5'>
          <div className='flex items-center gap-2.5'>
            <IconBadge size='title'>
              <Server />
            </IconBadge>
            <h3 className='text-base font-semibold tracking-tight wrap-anywhere sm:text-lg'>
              {t('Model deployment service is disabled')}
            </h3>
          </div>
          <Alert variant='default'>
            <AlertCircle className='h-4 w-4' />
            <AlertTitle>{t('Configuration required')}</AlertTitle>
            <AlertDescription>
              {t(
                'Please enable io.net model deployment service and configure an API key in System Settings.'
              )}
            </AlertDescription>
          </Alert>
          <Button
            onClick={handleGoToSettings}
            className='h-auto min-h-8 max-w-full self-start whitespace-normal'
          >
            <Settings data-icon='inline-start' />
            {t('Go to settings')}
          </Button>
        </section>
      </div>
    )
  }

  // Connection error state
  if (connectionOk === false && connectionError) {
    return (
      <div className='h-full overflow-auto'>
        <section className='bg-card flex max-w-2xl min-w-0 flex-col gap-3 rounded-xl border p-3.5 sm:p-5'>
          <div className='flex items-center gap-2.5'>
            <IconBadge tone='destructive' size='title'>
              <WifiOff />
            </IconBadge>
            <h3 className='text-base font-semibold tracking-tight wrap-anywhere sm:text-lg'>
              {t('Connection failed')}
            </h3>
          </div>
          <Alert variant='destructive'>
            <AlertCircle className='h-4 w-4' />
            <AlertTitle>{t('Connection error')}</AlertTitle>
            <AlertDescription className='wrap-anywhere'>
              {t(connectionError)}
            </AlertDescription>
          </Alert>
          <div className='flex flex-wrap items-center gap-2'>
            <Button variant='outline' onClick={onRetry}>
              {t('Retry')}
            </Button>
            <Button
              onClick={handleGoToSettings}
              className='h-auto min-h-8 max-w-full whitespace-normal'
            >
              <Settings data-icon='inline-start' />
              {t('Go to settings')}
            </Button>
          </div>
        </section>
      </div>
    )
  }

  return children
}
