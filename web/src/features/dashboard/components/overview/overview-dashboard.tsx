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
import { Link } from '@tanstack/react-router'
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  CreditCard,
  FileText,
  KeyRound,
  ListChecks,
  RadioTower,
  ShieldCheck,
  TerminalSquare,
  Timer,
  type LucideIcon,
} from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { SectionPageLayout } from '@/components/layout'
import {
  CardStaggerContainer,
  CardStaggerItem,
} from '@/components/page-transition'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { IconBadgeTone } from '@/components/ui/icon-badge'
import { DASHBOARD_PRIMARY_ACTION_CLASS_NAME } from '@/features/dashboard/constants'
import { fetchTokenKey, getApiKeys } from '@/features/keys/api'
import type { ApiKey } from '@/features/keys/types'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { getUserModels } from '@/lib/api'
import { handleServerError } from '@/lib/handle-server-error'
import { ROLE } from '@/lib/roles'
import { requireServerSuccess } from '@/lib/server-error-message'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import {
  useApiInfo,
  useDashboardContentVisibility,
} from '../../hooks/use-status-data'
import { AnnouncementsPanel } from './announcements-panel'
import { ApiInfoPanel } from './api-info-panel'
import { FAQPanel } from './faq-panel'
import { PerformanceHealthPanel } from './performance-health-panel'
import { SummaryCards } from './summary-cards'
import { UptimePanel } from './uptime-panel'

const SETUP_GUIDE_VISIBILITY_STORAGE_KEY =
  'dashboard_overview_setup_guide_expanded'

type DashboardActionPath =
  | '/keys'
  | '/wallet'
  | '/playground'
  | '/channels'
  | '/usage-logs'
  | '/pricing'

interface StartStep {
  title: string
  description: string
  to: DashboardActionPath
  icon: LucideIcon
  completed: boolean
}

interface QuickAction {
  title: string
  description: string
  to: DashboardActionPath
  icon: LucideIcon
  adminOnly?: boolean
}

interface RequestExample {
  endpoint: string
  model: string
  keyName: string
  keyId?: number
  displayKey: string
  ready: boolean
}

interface HeroSignal {
  label: string
  value: string
  icon: LucideIcon
  tone: IconBadgeTone
}

function getSavedSetupGuideExpanded(): boolean | null {
  if (typeof window === 'undefined') return null
  const saved = window.localStorage.getItem(SETUP_GUIDE_VISIBILITY_STORAGE_KEY)
  if (saved === 'expanded') return true
  if (saved === 'collapsed') return false
  return null
}

function saveSetupGuideExpanded(expanded: boolean): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(
    SETUP_GUIDE_VISIBILITY_STORAGE_KEY,
    expanded ? 'expanded' : 'collapsed'
  )
}

function getCurrentOrigin(): string {
  if (typeof window === 'undefined') return ''
  return window.location.origin
}

function normalizeEndpoint(sourceUrl?: string): string {
  const fallback = `${getCurrentOrigin()}/v1/chat/completions`
  const trimmed = sourceUrl?.trim()
  if (!trimmed) return fallback

  const withoutTrailingSlash = trimmed.replace(/\/+$/, '')
  if (withoutTrailingSlash.endsWith('/v1/chat/completions')) {
    return withoutTrailingSlash
  }
  if (withoutTrailingSlash.endsWith('/v1')) {
    return `${withoutTrailingSlash}/chat/completions`
  }
  return `${withoutTrailingSlash}/v1/chat/completions`
}

function getPreferredKey(keys: ApiKey[]): ApiKey | null {
  return keys.find((item) => item.status === 1) ?? keys[0] ?? null
}

function formatDisplayKey(key?: string): string {
  if (!key) return 'sk-...'
  if (key.length <= 14) return key
  return `${key.slice(0, 7)}...${key.slice(-4)}`
}

function buildCurlCommand(args: {
  endpoint: string
  apiKey: string
  model: string
}): string {
  return [
    `curl ${args.endpoint} \\`,
    '  -H "Content-Type: application/json" \\',
    `  -H "Authorization: Bearer ${args.apiKey}" \\`,
    `  -d '{"model":"${args.model}","messages":[{"role":"user","content":"Say hello in one sentence."}]}'`,
  ].join('\n')
}

function StartStepItem(props: { step: StartStep; index: number }) {
  const Icon = props.step.icon
  const StatusIcon = props.step.completed ? Check : Circle

  return (
    <li className='min-w-0'>
      <Link
        to={props.step.to}
        className='hover:bg-accent/60 focus-visible:outline-ring flex h-full min-w-0 items-start gap-3 px-5 py-4 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 sm:px-6'
      >
        <span
          className='text-muted-foreground mt-0.5 text-xs font-medium tabular-nums'
          aria-hidden='true'
        >
          {props.index + 1}.
        </span>
        <div className='min-w-0 flex-1'>
          <div className='flex items-start gap-2'>
            <Icon
              className='text-muted-foreground mt-0.5 size-4 shrink-0'
              aria-hidden='true'
            />
            <h4 className='min-w-0 flex-1 text-sm font-semibold wrap-anywhere'>
              {props.step.title}
            </h4>
            <StatusIcon
              className={cn(
                'mt-0.5 size-4 shrink-0',
                props.step.completed ? 'text-primary' : 'text-muted-foreground'
              )}
              aria-hidden='true'
            />
          </div>
          <p className='text-muted-foreground mt-1.5 max-w-sm text-xs leading-relaxed'>
            {props.step.description}
          </p>
        </div>
      </Link>
    </li>
  )
}

function RequestPreview(props: {
  example: RequestExample
  signals: HeroSignal[]
}) {
  const { t } = useTranslation()
  const [isCopying, setIsCopying] = useState(false)
  const { copyToClipboard } = useCopyToClipboard({ notify: false })
  const previewCurl = buildCurlCommand({
    endpoint: props.example.endpoint,
    apiKey: props.example.displayKey,
    model: props.example.model,
  })
  const handleCopyRequest = async () => {
    if (!props.example.keyId || isCopying) return

    setIsCopying(true)
    try {
      const result = await fetchTokenKey(props.example.keyId)
      const key = result.success && result.data?.key ? result.data.key : ''
      if (!key) {
        handleServerError(result, t('Failed to copy to clipboard'))
        return
      }

      const realCurl = buildCurlCommand({
        endpoint: props.example.endpoint,
        apiKey: `sk-${key}`,
        model: props.example.model,
      })
      const copied = await copyToClipboard(realCurl)
      if (copied) {
        toast.success(t('Copied to clipboard'))
      } else {
        toast.error(t('Failed to copy to clipboard'))
      }
    } catch (error) {
      handleServerError(error, t('Failed to copy to clipboard'))
    } finally {
      setIsCopying(false)
    }
  }

  return (
    <div className='border-border bg-muted/55 flex min-w-0 flex-col justify-center gap-3 border-t px-5 py-5 sm:px-6 @3xl/guide:border-s @3xl/guide:border-t-0'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex min-w-0 items-center gap-2'>
          <TerminalSquare
            className='text-primary size-4 shrink-0'
            aria-hidden='true'
          />
          <div className='min-w-0'>
            <div className='text-sm font-semibold wrap-anywhere'>
              {t('First API request')}
            </div>
            <div className='text-muted-foreground text-xs wrap-anywhere'>
              {props.example.ready
                ? props.example.keyName
                : t('Create an API key to unlock the real request')}
            </div>
          </div>
        </div>
        {props.example.ready ? (
          <Button
            variant='outline'
            size='sm'
            className='h-7 gap-1.5 px-2 text-xs'
            disabled={isCopying}
            onClick={handleCopyRequest}
            aria-label={t('Copy ready-to-run curl')}
          >
            <Copy data-icon='inline-start' />
            {isCopying ? t('Loading') : t('Copy')}
          </Button>
        ) : (
          <Button
            size='sm'
            variant='outline'
            className='px-3 text-xs'
            render={<Link to='/keys' />}
          >
            {t('Create API Key')}
          </Button>
        )}
      </div>

      <pre className='border-border bg-card text-card-foreground min-w-0 rounded-lg border px-3 py-2.5 font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap'>
        <code>{previewCurl}</code>
      </pre>

      <dl className='divide-border grid divide-y'>
        {props.signals.map((signal) => {
          const Icon = signal.icon

          return (
            <div
              key={signal.label}
              className='flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-1.5'
            >
              <dt className='text-muted-foreground flex min-w-0 items-center gap-2 text-xs'>
                <Icon className='size-3.5 shrink-0' aria-hidden='true' />
                {signal.label}
              </dt>
              <dd className='min-w-0 text-xs font-medium wrap-anywhere'>
                {signal.value}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}

function QuickActionItem(props: { action: QuickAction }) {
  const Icon = props.action.icon

  return (
    <Button
      variant='ghost'
      className='h-auto min-w-0 justify-start gap-3 px-3 py-2.5 text-start whitespace-normal'
      render={<Link to={props.action.to} />}
    >
      <Icon
        className='text-primary mt-0.5 size-4 shrink-0 self-start'
        aria-hidden='true'
      />
      <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <span className='text-sm font-semibold wrap-anywhere'>
          {props.action.title}
        </span>
        <span className='text-muted-foreground text-xs leading-relaxed'>
          {props.action.description}
        </span>
      </span>
    </Button>
  )
}

function CompactQuickAction(props: { action: QuickAction }) {
  const Icon = props.action.icon

  return (
    <Button
      variant='outline'
      size='sm'
      className='h-8 min-w-24 gap-1.5 px-3 text-xs font-semibold'
      render={<Link to={props.action.to} />}
    >
      <Icon data-icon='inline-start' />
      <span>{props.action.title}</span>
    </Button>
  )
}

export function OverviewDashboard() {
  const { t } = useTranslation()
  const setupGuideId = useId()
  const setupGuideToggleRef = useRef<HTMLButtonElement>(null)
  const user = useAuthStore((state) => state.auth.user)
  const { items: apiInfoItems } = useApiInfo()
  const {
    apiInfo: showApiInfoPanel,
    announcements: showAnnouncementsPanel,
    faq: showFAQPanel,
    uptimeKuma: showUptimePanel,
  } = useDashboardContentVisibility()
  const [manualSetupGuideExpanded, setManualSetupGuideExpanded] = useState<
    boolean | null
  >(() => getSavedSetupGuideExpanded())

  const requestCount = Number(user?.request_count ?? 0)
  const remainQuota = Number(user?.quota ?? 0)
  const usedQuota = Number(user?.used_quota ?? 0)
  const isAdmin = Boolean(user?.role && user.role >= ROLE.ADMIN)

  const apiKeysQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'api-keys'],
    queryFn: async () => {
      const result = requireServerSuccess(await getApiKeys({ p: 1, size: 10 }))
      return result.success ? (result.data?.items ?? []) : []
    },
    staleTime: 60 * 1000,
  })

  const modelsQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'user-models'],
    queryFn: async () => {
      const result = requireServerSuccess(await getUserModels())
      return result.success ? (result.data ?? []) : []
    },
    staleTime: 5 * 60 * 1000,
  })

  const preferredKey = useMemo(
    () => getPreferredKey(apiKeysQuery.data ?? []),
    [apiKeysQuery.data]
  )

  const startSteps = useMemo<StartStep[]>(
    () => [
      {
        title: t('Create API Key'),
        description: t('Create a key for your app or service'),
        to: '/keys',
        icon: KeyRound,
        completed: Boolean(preferredKey),
      },
      {
        title: t('Add credits'),
        description: t('Keep enough balance before production traffic'),
        to: '/wallet',
        icon: CreditCard,
        completed: remainQuota > 0 || usedQuota > 0,
      },
      {
        title: t('Send a request'),
        description: t('Verify routing with Playground or your client'),
        to: '/playground',
        icon: TerminalSquare,
        completed: requestCount > 0,
      },
    ],
    [preferredKey, remainQuota, requestCount, t, usedQuota]
  )

  const quickActions = useMemo<QuickAction[]>(
    () => [
      {
        title: t('API Keys'),
        description: t('Create a key for your app or service'),
        to: '/keys',
        icon: KeyRound,
      },
      {
        title: t('Channels'),
        description: t('Configure upstream providers and routing.'),
        to: '/channels',
        icon: RadioTower,
        adminOnly: true,
      },
      {
        title: t('Usage Logs'),
        description: t('Inspect requests, errors, and billing details'),
        to: '/usage-logs',
        icon: FileText,
      },
      {
        title: t('Pricing'),
        description: t('Review model rates before scaling traffic'),
        to: '/pricing',
        icon: BookOpen,
      },
    ],
    [t]
  )

  const visibleQuickActions = useMemo(
    () => quickActions.filter((action) => !action.adminOnly || isAdmin),
    [isAdmin, quickActions]
  )

  const heroSignals = useMemo<HeroSignal[]>(
    () => [
      {
        label: t('Route active'),
        value: apiInfoItems.length > 0 ? t('Online') : t('Current domain'),
        icon: RadioTower,
        tone: 'info',
      },
      {
        label: t('Auth configured'),
        value: preferredKey ? t('Secured') : t('Needs API key'),
        icon: ShieldCheck,
        tone: 'success',
      },
      {
        label: t('Model selected'),
        value: modelsQuery.data?.[0] ?? t('Loading'),
        icon: Timer,
        tone: 'chart-4',
      },
    ],
    [apiInfoItems.length, modelsQuery.data, preferredKey, t]
  )

  const requestExample = useMemo<RequestExample>(() => {
    const endpoint = normalizeEndpoint(apiInfoItems[0]?.url)
    const model = modelsQuery.data?.[0] ?? 'gpt-4o-mini'
    const keyName = preferredKey?.name ?? t('No API key yet')
    const ready = Boolean(preferredKey?.id && model)

    return {
      endpoint,
      model,
      keyName,
      keyId: preferredKey?.id,
      displayKey: preferredKey
        ? formatDisplayKey(`sk-${preferredKey.key}`)
        : 'sk-...',
      ready,
    }
  }, [apiInfoItems, modelsQuery.data, preferredKey, t])

  const completedStepCount = startSteps.filter((step) => step.completed).length
  const setupComplete = completedStepCount === startSteps.length
  const setupStatusReady = apiKeysQuery.isFetched && Boolean(user)
  const setupGuideExpanded =
    manualSetupGuideExpanded ?? (setupStatusReady && !setupComplete)
  const showLeftContentPanels =
    isAdmin || showApiInfoPanel || showAnnouncementsPanel || showFAQPanel
  const showContentPanels = showLeftContentPanels || showUptimePanel

  const handleSetupGuideToggle = () => {
    const nextExpanded = !setupGuideExpanded
    setManualSetupGuideExpanded(nextExpanded)
    saveSetupGuideExpanded(nextExpanded)
    if (!nextExpanded && setupComplete) {
      setupGuideToggleRef.current?.focus()
    }
  }

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{t('Overview')}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        {setupStatusReady && setupComplete && (
          <Button
            ref={setupGuideToggleRef}
            variant='outline'
            size='sm'
            className='h-8 px-3 text-xs'
            aria-expanded={setupGuideExpanded}
            aria-controls={setupGuideId}
            onClick={handleSetupGuideToggle}
          >
            <ListChecks data-icon='inline-start' />
            {t('Setup guide')}
          </Button>
        )}
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className='flex min-w-0 flex-col gap-6'>
          <SummaryCards />

          <div id={setupGuideId} hidden={!setupGuideExpanded}>
            {setupGuideExpanded && (
              <CardStaggerContainer>
                <CardStaggerItem>
                  <Card className='@container/guide gap-0 py-0'>
                    <div className='grid min-w-0 @3xl/guide:grid-cols-[minmax(0,1.03fr)_minmax(0,1fr)]'>
                      <div className='flex min-w-0 flex-col justify-center gap-5 px-5 py-5 sm:px-7 sm:py-6'>
                        <div>
                          <div className='flex flex-wrap items-center gap-3'>
                            <span className='text-muted-foreground inline-flex items-center gap-2 text-xs font-medium'>
                              <RadioTower
                                className='size-3.5'
                                aria-hidden='true'
                              />
                              {t('Get started')}
                            </span>
                            <span className='text-muted-foreground text-xs tabular-nums'>
                              {completedStepCount}/{startSteps.length}
                            </span>
                          </div>
                          <h3 className='text-foreground mt-2 max-w-xl text-xl leading-tight font-semibold tracking-tight sm:text-2xl'>
                            {t('Build on your API gateway in minutes')}
                          </h3>
                          <p className='text-muted-foreground mt-2 max-w-lg text-sm leading-relaxed'>
                            {t(
                              'A focused home for keys, balance, routing, and service health.'
                            )}
                          </p>
                        </div>

                        <div className='flex flex-wrap items-center gap-3'>
                          <Button
                            className={cn(
                              'h-9 px-4',
                              DASHBOARD_PRIMARY_ACTION_CLASS_NAME
                            )}
                            render={<Link to='/keys' />}
                          >
                            <KeyRound data-icon='inline-start' />
                            {t('Create API Key')}
                          </Button>
                          <Button
                            variant='outline'
                            className='h-9 px-4 text-xs'
                            aria-expanded={setupGuideExpanded}
                            aria-controls={setupGuideId}
                            onClick={handleSetupGuideToggle}
                          >
                            <ChevronUp data-icon='inline-start' />
                            {t('Hide setup guide')}
                          </Button>
                        </div>
                      </div>

                      <RequestPreview
                        example={requestExample}
                        signals={heroSignals}
                      />
                    </div>
                    <ol className='border-border divide-border grid divide-y border-y @2xl/guide:grid-cols-3 @2xl/guide:divide-x @2xl/guide:divide-y-0'>
                      {startSteps.map((step, index) => (
                        <StartStepItem
                          key={step.title}
                          step={step}
                          index={index}
                        />
                      ))}
                    </ol>
                    <div className='grid min-w-0 gap-3 px-2 py-4 sm:px-3'>
                      <div className='px-3'>
                        <div className='text-muted-foreground text-xs font-medium'>
                          {t('Recommended actions')}
                        </div>
                        <h3 className='mt-0.5 text-base font-semibold tracking-tight'>
                          {t('Keep the platform ready')}
                        </h3>
                      </div>
                      <div className='grid min-w-0 gap-1 @lg/guide:grid-cols-2 @4xl/guide:grid-cols-4'>
                        {visibleQuickActions.map((action) => (
                          <QuickActionItem key={action.title} action={action} />
                        ))}
                      </div>
                    </div>
                  </Card>
                </CardStaggerItem>
              </CardStaggerContainer>
            )}
          </div>

          {!setupGuideExpanded && !setupComplete && (
            <CardStaggerContainer>
              <CardStaggerItem className='border-border bg-card overflow-hidden rounded-xl border'>
                <div className='flex flex-wrap items-center justify-between gap-4 p-5'>
                  <div className='flex min-w-0 flex-1 items-center gap-4'>
                    <span className='border-border bg-accent text-accent-foreground flex size-11 items-center justify-center rounded-lg border'>
                      <Check className='size-5' aria-hidden='true' />
                    </span>
                    <div className='min-w-0'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <h3 className='truncate text-base font-semibold'>
                          {t('Setup guide')}
                        </h3>
                        <span className='text-muted-foreground text-xs font-medium tabular-nums'>
                          {t('Setup progress: {{completed}}/{{total}}', {
                            completed: completedStepCount,
                            total: startSteps.length,
                          })}
                        </span>
                      </div>
                      <p className='text-muted-foreground mt-1 line-clamp-1 text-xs'>
                        {t('Setup guide is collapsed. Expand it anytime.')}
                      </p>
                    </div>
                  </div>
                  <div className='flex flex-wrap items-center gap-2'>
                    {visibleQuickActions.map((action) => (
                      <CompactQuickAction key={action.title} action={action} />
                    ))}
                    <Button
                      variant='outline'
                      size='sm'
                      className='h-9 px-4 text-xs'
                      aria-expanded={setupGuideExpanded}
                      aria-controls={setupGuideId}
                      onClick={handleSetupGuideToggle}
                    >
                      <ChevronDown data-icon='inline-start' />
                      {t('Show setup guide')}
                    </Button>
                  </div>
                </div>
              </CardStaggerItem>
            </CardStaggerContainer>
          )}

          {showContentPanels && (
            <CardStaggerContainer
              className={cn(
                'grid grid-cols-1 gap-5',
                showLeftContentPanels &&
                  showUptimePanel &&
                  'xl:grid-cols-[minmax(0,1fr)_21rem]'
              )}
            >
              {showLeftContentPanels && (
                <div
                  className={cn(
                    'grid min-w-0 grid-cols-1 gap-5',
                    (showApiInfoPanel ||
                      showAnnouncementsPanel ||
                      showFAQPanel) &&
                      'lg:grid-cols-2'
                  )}
                >
                  {isAdmin && (
                    <CardStaggerItem className='lg:col-span-2'>
                      <PerformanceHealthPanel />
                    </CardStaggerItem>
                  )}
                  {showApiInfoPanel && (
                    <CardStaggerItem>
                      <ApiInfoPanel />
                    </CardStaggerItem>
                  )}
                  {showAnnouncementsPanel && (
                    <CardStaggerItem>
                      <AnnouncementsPanel />
                    </CardStaggerItem>
                  )}
                  {showFAQPanel && (
                    <CardStaggerItem>
                      <FAQPanel />
                    </CardStaggerItem>
                  )}
                </div>
              )}
              {showUptimePanel && (
                <CardStaggerItem>
                  <UptimePanel />
                </CardStaggerItem>
              )}
            </CardStaggerContainer>
          )}
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
