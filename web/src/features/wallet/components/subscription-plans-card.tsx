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
import { Crown, RefreshCw } from 'lucide-react'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { TitledCard } from '@/components/ui/titled-card'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  getPublicPlans,
  getSelfSubscriptionFull,
  updateBillingPreference,
} from '@/features/subscriptions/api'
import { SubscriptionPurchaseDialog } from '@/features/subscriptions/components/dialogs/subscription-purchase-dialog'
import { formatDuration, formatResetPeriod } from '@/features/subscriptions/lib'
import type {
  PlanRecord,
  UserSubscriptionRecord,
} from '@/features/subscriptions/types'
import { toIntlLocale } from '@/i18n/languages'
import { formatQuota } from '@/lib/format'
import { handleServerError } from '@/lib/handle-server-error'
import { requireServerSuccess } from '@/lib/server-error-message'
import { cn } from '@/lib/utils'

import type { PaymentMethod, TopupInfo } from '../types'

interface SubscriptionPlansCardProps {
  topupInfo: TopupInfo | null
  onAvailabilityChange?: (available: boolean) => void
  userQuota?: number
  onPurchaseSuccess?: () => void | Promise<void>
}

function getEpayMethods(payMethods: PaymentMethod[] = []): PaymentMethod[] {
  return payMethods.filter(
    (m) =>
      m?.type &&
      m.type !== 'stripe' &&
      m.type !== 'creem' &&
      m.type !== 'bepusdt'
  )
}

function getBillingPreferenceLabel(
  preference: string,
  t: (key: string) => string
): string {
  switch (preference) {
    case 'subscription_first':
      return t('Subscription First')
    case 'wallet_first':
      return t('Wallet First')
    case 'subscription_only':
      return t('Subscription Only')
    case 'wallet_only':
      return t('Wallet Only')
    default:
      return preference
  }
}

export function SubscriptionPlansCard({
  topupInfo,
  onAvailabilityChange,
  userQuota,
  onPurchaseSuccess,
}: SubscriptionPlansCardProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)

  const [plans, setPlans] = useState<PlanRecord[]>([])
  const [activeSubscriptions, setActiveSubscriptions] = useState<
    UserSubscriptionRecord[]
  >([])
  const [allSubscriptions, setAllSubscriptions] = useState<
    UserSubscriptionRecord[]
  >([])
  const [billingPreference, setBillingPreference] =
    useState('subscription_first')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [purchaseOpen, setPurchaseOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<PlanRecord | null>(null)

  const enableStripe = !!topupInfo?.enable_stripe_topup
  const enableCreem = !!topupInfo?.enable_creem_topup
  const enableWaffoPancake = !!topupInfo?.enable_waffo_pancake_topup
  const enableOnlineTopUp = !!topupInfo?.enable_online_topup
  const epayMethods = useMemo(
    () => getEpayMethods(topupInfo?.pay_methods),
    [topupInfo?.pay_methods]
  )

  const fetchPlans = useCallback(async () => {
    try {
      const res = requireServerSuccess(await getPublicPlans())
      if (res.success) {
        setPlans(res.data || [])
      }
    } catch (error) {
      handleServerError(error)
      setPlans([])
    }
  }, [])

  const fetchSelfSubscription = useCallback(async () => {
    try {
      const res = requireServerSuccess(await getSelfSubscriptionFull())
      if (res.success && res.data) {
        setBillingPreference(
          res.data.billing_preference || 'subscription_first'
        )
        setActiveSubscriptions(res.data.subscriptions || [])
        setAllSubscriptions(res.data.all_subscriptions || [])
      }
    } catch (error) {
      handleServerError(error)
    }
  }, [])

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      await Promise.all([fetchPlans(), fetchSelfSubscription()])
      setLoading(false)
    }
    init()
  }, [fetchPlans, fetchSelfSubscription])

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await fetchSelfSubscription()
    } finally {
      setRefreshing(false)
    }
  }

  const handlePreferenceChange = async (pref: string) => {
    const previous = billingPreference
    setBillingPreference(pref)
    try {
      const res = await updateBillingPreference(pref)
      if (res.success) {
        toast.success(t('Updated successfully'))
        const normalized = res.data?.billing_preference || pref
        setBillingPreference(normalized)
      } else {
        handleServerError(res, t('Update failed'))
        setBillingPreference(previous)
      }
    } catch (error) {
      handleServerError(error, t('Request failed'))
      setBillingPreference(previous)
    }
  }

  const hasActive = activeSubscriptions.length > 0
  const hasAny = allSubscriptions.length > 0
  const isAvailable = loading || plans.length > 0 || hasAny
  const disablePref = !hasActive
  const isSubPref =
    billingPreference === 'subscription_first' ||
    billingPreference === 'subscription_only'

  const planPurchaseCountMap = useMemo(() => {
    const map = new Map<number, number>()
    for (const sub of allSubscriptions) {
      const planId = sub?.subscription?.plan_id
      if (!planId) continue
      map.set(planId, (map.get(planId) || 0) + 1)
    }
    return map
  }, [allSubscriptions])

  useEffect(() => {
    onAvailabilityChange?.(isAvailable)
  }, [isAvailable, onAvailabilityChange])

  const planTitleMap = useMemo(() => {
    const map = new Map<number, string>()
    for (const p of plans) {
      if (p?.plan?.id) {
        map.set(p.plan.id, p.plan.title || '')
      }
    }
    return map
  }, [plans])

  const getRemainingDays = (sub: UserSubscriptionRecord) => {
    const endTime = sub?.subscription?.end_time || 0
    if (!endTime) return 0
    const now = Date.now() / 1000
    return Math.max(0, Math.ceil((endTime - now) / 86400))
  }

  const getUsagePercent = (sub: UserSubscriptionRecord) => {
    const total = Number(sub?.subscription?.amount_total || 0)
    const used = Number(sub?.subscription?.amount_used || 0)
    if (total <= 0) return 0
    return Math.round((used / total) * 100)
  }

  if (loading) {
    return (
      <Card data-card-hover='false' className='gap-0 overflow-hidden py-0'>
        <CardHeader className='border-b p-3 !pb-3 sm:p-5 sm:!pb-5'>
          <Skeleton className='h-6 w-32' />
        </CardHeader>
        <CardContent className='flex flex-col gap-3 p-3 sm:p-5'>
          <Skeleton className='h-12 w-full' />
          <Skeleton className='h-20 w-full' />
        </CardContent>
      </Card>
    )
  }

  if (plans.length === 0 && !hasAny) {
    return null
  }

  return (
    <>
      <TitledCard
        title={t('My Subscriptions')}
        icon={<Crown className='h-4 w-4' />}
        disableHoverEffect
        contentClassName='flex min-w-0 flex-col gap-4'
      >
        {/* My subscriptions & billing preference */}
        <div className='min-w-0'>
          <div className='border-border flex min-w-0 flex-wrap items-center justify-between gap-2 border-b pb-3'>
            <span className='min-w-0 text-sm font-semibold wrap-anywhere'>
              {t('Billing Source')}
            </span>
            <div className='flex min-w-0 grow basis-36 items-center gap-1.5'>
              <Select
                items={[
                  {
                    value: 'subscription_first',
                    label: (
                      <>
                        {getBillingPreferenceLabel('subscription_first', t)}
                        {disablePref ? ` (${t('No Active')})` : ''}
                      </>
                    ),
                  },
                  {
                    value: 'wallet_first',
                    label: getBillingPreferenceLabel('wallet_first', t),
                  },
                  {
                    value: 'subscription_only',
                    label: (
                      <>
                        {getBillingPreferenceLabel('subscription_only', t)}
                        {disablePref ? ` (${t('No Active')})` : ''}
                      </>
                    ),
                  },
                  {
                    value: 'wallet_only',
                    label: getBillingPreferenceLabel('wallet_only', t),
                  },
                ]}
                value={billingPreference}
                onValueChange={(v) => v !== null && handlePreferenceChange(v)}
              >
                <SelectTrigger
                  aria-label={t('Billing Source')}
                  className='h-auto min-h-8 min-w-0 flex-1 whitespace-normal *:data-[slot=select-value]:wrap-anywhere'
                >
                  <SelectValue>
                    {getBillingPreferenceLabel(billingPreference, t)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>
                    <SelectItem
                      value='subscription_first'
                      disabled={disablePref}
                    >
                      {getBillingPreferenceLabel('subscription_first', t)}
                      {disablePref ? ` (${t('No Active')})` : ''}
                    </SelectItem>
                    <SelectItem value='wallet_first'>
                      {getBillingPreferenceLabel('wallet_first', t)}
                    </SelectItem>
                    <SelectItem
                      value='subscription_only'
                      disabled={disablePref}
                    >
                      {getBillingPreferenceLabel('subscription_only', t)}
                      {disablePref ? ` (${t('No Active')})` : ''}
                    </SelectItem>
                    <SelectItem value='wallet_only'>
                      {getBillingPreferenceLabel('wallet_only', t)}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Button
                variant='ghost'
                size='icon'
                aria-label={t('Refresh')}
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <RefreshCw
                  aria-hidden='true'
                  className={cn('size-3.5', refreshing && 'animate-spin')}
                />
              </Button>
            </div>
          </div>

          {disablePref && isSubPref && (
            <p className='text-muted-foreground mt-2 px-1 text-sm leading-relaxed'>
              {billingPreference === 'subscription_only'
                ? t(
                    'Preference saved as {{pref}}, but no active subscription. Requests will be rejected.',
                    { pref: t('Subscription Only') }
                  )
                : t(
                    'Preference saved as {{pref}}, but no active subscription. Wallet will be used automatically.',
                    { pref: t('Subscription First') }
                  )}
            </p>
          )}

          {hasAny && (
            <ul
              aria-label={t('My Subscriptions')}
              tabIndex={0}
              className='divide-border focus-visible:ring-ring mt-2 max-h-80 divide-y overflow-y-auto rounded-md outline-none focus-visible:ring-2'
            >
              {allSubscriptions.map((sub) => {
                const subscription = sub.subscription
                const totalAmount = Number(subscription?.amount_total || 0)
                const usedAmount = Number(subscription?.amount_used || 0)
                const remainAmount =
                  totalAmount > 0 ? Math.max(0, totalAmount - usedAmount) : 0
                const planTitle = planTitleMap.get(subscription?.plan_id) || ''
                const remainDays = getRemainingDays(sub)
                const usagePercent = getUsagePercent(sub)
                const now = Date.now() / 1000
                const isExpired = (subscription?.end_time || 0) < now
                const isCancelled = subscription?.status === 'cancelled'
                const isActive = subscription?.status === 'active' && !isExpired
                const nextResetTime = subscription?.next_reset_time ?? 0
                let statusBadge = (
                  <StatusBadge
                    label={t('Expired')}
                    variant='warning'
                    showDot
                    copyable={false}
                  />
                )
                if (isActive) {
                  statusBadge = (
                    <StatusBadge
                      label={t('Active')}
                      variant='success'
                      showDot
                      copyable={false}
                    />
                  )
                } else if (isCancelled) {
                  statusBadge = (
                    <StatusBadge
                      label={t('Cancelled')}
                      variant='neutral'
                      copyable={false}
                    />
                  )
                }

                let endTimeLabel = t('Expired at')
                if (isActive) {
                  endTimeLabel = t('Until')
                } else if (isCancelled) {
                  endTimeLabel = t('Cancelled at')
                }

                return (
                  <li
                    key={subscription?.id}
                    className='min-w-0 px-1 py-3 text-sm sm:px-2'
                  >
                    <div className='flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1'>
                      <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
                        <h3 className='min-w-0 text-sm font-semibold wrap-anywhere'>
                          {planTitle
                            ? `${planTitle} · ${t('Subscription')} #${subscription?.id}`
                            : `${t('Subscription')} #${subscription?.id}`}
                        </h3>
                        {statusBadge}
                      </div>
                      {isActive && (
                        <span className='text-muted-foreground'>
                          {t('{{count}} days remaining', {
                            count: remainDays,
                          })}
                        </span>
                      )}
                    </div>
                    <div className='text-muted-foreground mt-1.5 wrap-anywhere tabular-nums'>
                      {endTimeLabel}{' '}
                      {subscription?.end_time
                        ? new Date(subscription.end_time * 1000).toLocaleString(
                            locale
                          )
                        : '—'}
                    </div>
                    {isActive && nextResetTime > 0 && (
                      <div className='text-muted-foreground mt-1'>
                        {t('Next reset')}:{' '}
                        {new Date(nextResetTime * 1000).toLocaleString(locale)}
                      </div>
                    )}
                    <dl className='mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)] items-baseline gap-2 wrap-anywhere'>
                      <dt className='text-muted-foreground'>
                        {t('Total Quota')}
                      </dt>
                      <dd className='min-w-0 text-end font-medium tabular-nums'>
                        {totalAmount > 0 ? (
                          <Tooltip>
                            <TooltipTrigger
                              render={<span className='cursor-help' />}
                            >
                              {formatQuota(usedAmount)}/
                              {formatQuota(totalAmount)} · {t('Remaining')}{' '}
                              {formatQuota(remainAmount)}
                            </TooltipTrigger>
                            <TooltipContent className='max-w-[calc(100vw-2rem)] wrap-anywhere'>
                              {t('Raw Quota')}: {usedAmount}/{totalAmount} ·{' '}
                              {t('Remaining')} {remainAmount}
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          t('Unlimited')
                        )}
                        {totalAmount > 0 && (
                          <span className='text-muted-foreground mt-0.5 block font-normal'>
                            {t('Used')} {usagePercent}%
                          </span>
                        )}
                      </dd>
                    </dl>
                    {totalAmount > 0 && isActive && (
                      <Progress
                        value={usagePercent}
                        aria-label={t('Used')}
                        className='mt-2'
                      />
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {!hasAny && (
            <p className='text-muted-foreground mt-2 px-1 text-xs'>
              {t('No Active')}
            </p>
          )}
        </div>

        <section aria-label={t('Subscription Plans')} className='min-w-0'>
          <h3 className='border-border border-b pb-2 text-sm font-semibold'>
            {t('Subscription Plans')}
          </h3>
          {plans.length > 0 ? (
            <ul className='divide-border divide-y'>
              {plans.map((p) => {
                const plan = p?.plan
                if (!plan) return null
                const totalAmount = Number(plan.total_amount || 0)
                const price = Number(plan.price_amount || 0).toFixed(2)
                const limit = Number(plan.max_purchase_per_user || 0)
                const count = planPurchaseCountMap.get(plan.id) || 0
                const reached = limit > 0 && count >= limit

                const resetPeriod = formatResetPeriod(plan, t)

                return (
                  <li
                    key={plan.id}
                    className='flex min-w-0 flex-col gap-3 py-3.5'
                  >
                    <div className='grid min-w-0 grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-baseline gap-x-3'>
                      <div className='min-w-0'>
                        <h4 className='font-semibold wrap-anywhere'>
                          {plan.title || t('Subscription Plans')}
                        </h4>
                        {plan.subtitle && (
                          <p className='text-foreground mt-0.5 text-sm leading-relaxed wrap-anywhere'>
                            {plan.subtitle}
                          </p>
                        )}
                      </div>
                      <span className='min-w-0 text-end text-lg font-semibold wrap-anywhere tabular-nums'>
                        ${price}
                      </span>
                    </div>

                    <dl className='grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm leading-normal wrap-anywhere'>
                      <div className='min-w-0'>
                        <dt className='text-muted-foreground'>
                          {t('Validity Period')}
                        </dt>
                        <dd className='mt-0.5 font-medium'>
                          {formatDuration(plan, t)}
                        </dd>
                      </div>
                      <div className='min-w-0 text-end'>
                        <dt className='text-muted-foreground'>
                          {t('Total Quota')}
                        </dt>
                        <dd className='mt-0.5 font-medium tabular-nums'>
                          {totalAmount > 0
                            ? formatQuota(totalAmount)
                            : t('Unlimited')}
                        </dd>
                      </div>
                      {resetPeriod !== t('No Reset') && (
                        <div>
                          <dt className='text-muted-foreground'>
                            {t('Quota Reset')}
                          </dt>
                          <dd className='mt-0.5'>{resetPeriod}</dd>
                        </div>
                      )}
                      {limit > 0 && (
                        <div>
                          <dt className='text-muted-foreground'>
                            {t('Purchase Limit')}
                          </dt>
                          <dd className='mt-0.5 tabular-nums'>{limit}</dd>
                        </div>
                      )}
                      {plan.upgrade_group && (
                        <div>
                          <dt className='text-muted-foreground'>
                            {t('Upgrade Group')}
                          </dt>
                          <dd className='mt-0.5'>{plan.upgrade_group}</dd>
                        </div>
                      )}
                    </dl>

                    {reached ? (
                      <Tooltip>
                        <TooltipTrigger render={<div />}>
                          <Button
                            variant='outline'
                            className='h-auto min-h-8 w-full whitespace-normal'
                            disabled
                          >
                            {t('Limit Reached')}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {t('Purchase limit reached')} ({count}/{limit})
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <Button
                        variant='outline'
                        className='h-auto min-h-8 max-w-full self-start whitespace-normal'
                        onClick={() => {
                          setSelectedPlan(p)
                          setPurchaseOpen(true)
                        }}
                      >
                        {t('Subscribe Now')}
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className='text-muted-foreground py-4 text-center text-sm'>
              {t('No plans available')}
            </p>
          )}
        </section>
      </TitledCard>

      <SubscriptionPurchaseDialog
        open={purchaseOpen}
        onOpenChange={(open) => {
          setPurchaseOpen(open)
          if (!open) {
            fetchSelfSubscription()
          }
        }}
        plan={selectedPlan}
        enableStripe={enableStripe}
        enableCreem={enableCreem}
        enableWaffoPancake={enableWaffoPancake}
        enableOnlineTopUp={enableOnlineTopUp}
        epayMethods={epayMethods}
        userQuota={userQuota}
        onPurchaseSuccess={onPurchaseSuccess}
        purchaseLimit={
          selectedPlan?.plan?.max_purchase_per_user
            ? Number(selectedPlan.plan.max_purchase_per_user)
            : undefined
        }
        purchaseCount={
          selectedPlan?.plan?.id
            ? planPurchaseCountMap.get(selectedPlan.plan.id)
            : undefined
        }
      />
    </>
  )
}
