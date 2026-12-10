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
import { Check, Gift, ExternalLink, Loader2, WalletCards } from 'lucide-react'
import { useState, useEffect } from 'react'
import { Trans, useTranslation } from 'react-i18next'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { IconBadge } from '@/components/ui/icon-badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { TitledCard } from '@/components/ui/titled-card'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

import {
  formatCurrency,
  getDiscountLabel,
  getPaymentIcon,
  getMinTopupAmount,
  calculatePresetPricing,
} from '../lib'
import type {
  PaymentMethod,
  PresetAmount,
  TopupInfo,
  CreemProduct,
  WaffoPayMethod,
} from '../types'
import { CreemProductsSection } from './creem-products-section'

const paymentChannelClassName =
  'h-auto min-h-11 min-w-0 justify-start gap-2 px-3 py-2 text-start whitespace-normal aria-busy:border-primary/60 aria-busy:bg-primary/10 aria-busy:opacity-100'

interface RechargeFormCardProps {
  topupInfo: TopupInfo | null
  presetAmounts: PresetAmount[]
  selectedPreset: number | null
  onSelectPreset: (preset: PresetAmount) => void
  topupAmount: number
  onTopupAmountChange: (amount: number) => void
  paymentAmount: number
  paymentCurrency?: string
  calculating: boolean
  onPaymentMethodSelect: (method: PaymentMethod) => void
  paymentLoading: string | null
  redemptionCode: string
  onRedemptionCodeChange: (code: string) => void
  onRedeem: () => void
  redeeming: boolean
  topupLink?: string
  loading?: boolean
  priceRatio?: number
  usdExchangeRate?: number
  creemProducts?: CreemProduct[]
  enableCreemTopup?: boolean
  onCreemProductSelect?: (product: CreemProduct) => void
  enableWaffoTopup?: boolean
  waffoPayMethods?: WaffoPayMethod[]
  waffoMinTopup?: number
  onWaffoMethodSelect?: (method: WaffoPayMethod, index: number) => void
  enableWaffoPancakeTopup?: boolean
}

export function RechargeFormCard({
  topupInfo,
  presetAmounts,
  selectedPreset,
  onSelectPreset,
  topupAmount,
  onTopupAmountChange,
  paymentAmount,
  paymentCurrency,
  calculating,
  onPaymentMethodSelect,
  paymentLoading,
  redemptionCode,
  onRedemptionCodeChange,
  onRedeem,
  redeeming,
  topupLink,
  loading,
  priceRatio = 1,
  usdExchangeRate = 1,
  creemProducts,
  enableCreemTopup,
  onCreemProductSelect,
  enableWaffoTopup,
  waffoPayMethods,
  waffoMinTopup,
  onWaffoMethodSelect,
  enableWaffoPancakeTopup,
}: RechargeFormCardProps) {
  const { t } = useTranslation()
  const [localAmount, setLocalAmount] = useState(topupAmount.toString())

  useEffect(() => {
    // Empty string must survive, otherwise the field can never be cleared
    setLocalAmount((prev) =>
      prev === '' && topupAmount === 0 ? prev : topupAmount.toString()
    )
  }, [topupAmount])

  const handleAmountChange = (value: string) => {
    setLocalAmount(value)
    const numValue = Number.parseInt(value) || 0
    if (numValue >= 0) {
      onTopupAmountChange(numValue)
    }
  }

  const hasConfigurableTopup =
    topupInfo?.enable_bepusdt_topup ||
    topupInfo?.enable_online_topup ||
    topupInfo?.enable_stripe_topup ||
    enableWaffoTopup ||
    enableWaffoPancakeTopup
  const hasAnyTopup = hasConfigurableTopup || enableCreemTopup
  const hasStandardPaymentMethods =
    Array.isArray(topupInfo?.pay_methods) && topupInfo.pay_methods.length > 0
  const hasWaffoPaymentMethods =
    Array.isArray(waffoPayMethods) && waffoPayMethods.length > 0
  const minTopup = getMinTopupAmount(topupInfo)
  const redemptionEnabled = topupInfo?.enable_redemption !== false

  if (loading) {
    return (
      <Card
        data-card-hover='false'
        className='@container/recharge gap-0 overflow-hidden py-0'
      >
        <CardHeader className='border-b p-3 !pb-3 sm:p-5 sm:!pb-5'>
          <Skeleton className='h-6 w-32' />
          <Skeleton className='mt-2 h-4 w-48' />
        </CardHeader>
        <CardContent className='space-y-4 p-3 sm:space-y-6 sm:p-5'>
          <div className='space-y-4 sm:space-y-6'>
            {/* Preset Amounts Skeleton */}
            <div className='space-y-3'>
              <Skeleton className='h-3 w-16' />
              <div className='grid grid-cols-2 gap-2 @xl/recharge:grid-cols-4'>
                {Array.from({ length: 8 }, (_, index) => `preset-${index}`).map(
                  (key) => (
                    <Skeleton key={key} className='h-[72px] rounded-lg' />
                  )
                )}
              </div>
            </div>

            {/* Custom Amount Input Skeleton */}
            <div className='space-y-3'>
              <Skeleton className='h-3 w-28' />
              <Skeleton className='h-[42px] w-full' />
            </div>

            {/* Payment Methods Skeleton */}
            <div className='border-border space-y-3 border-t pt-3'>
              <Skeleton className='h-3 w-32' />
              <div className='flex flex-wrap gap-3'>
                {['primary', 'secondary', 'tertiary'].map((key) => (
                  <Skeleton key={key} className='h-10 w-24 rounded-lg' />
                ))}
              </div>
            </div>
          </div>

          {/* Redemption Code Section Skeleton */}
          <div className='space-y-3 border-t pt-8'>
            <Skeleton className='h-3 w-24' />
            <div className='flex gap-2'>
              <Skeleton className='h-10 flex-1' />
              <Skeleton className='h-10 w-20' />
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <TitledCard
      title={t('Add Funds')}
      description={t('Choose an amount and payment method')}
      descriptionClassName='text-sm leading-relaxed'
      icon={<WalletCards className='h-4 w-4' />}
      className='@container/recharge'
      disableHoverEffect
      contentClassName='space-y-4 sm:space-y-6'
    >
      {/* Online Topup Section */}
      {hasAnyTopup ? (
        <div className='space-y-4 sm:space-y-6'>
          {hasConfigurableTopup && (
            <>
              {presetAmounts.length > 0 && (
                <div className='space-y-2.5 sm:space-y-3'>
                  <h3 className='text-sm font-semibold'>{t('Amount')}</h3>
                  <div className='grid grid-cols-2 gap-2 @xl/recharge:grid-cols-4'>
                    {presetAmounts.map((preset) => {
                      const isSelected = selectedPreset === preset.value
                      const discount =
                        preset.discount ||
                        topupInfo?.discount?.[preset.value] ||
                        1.0
                      const {
                        displayValue,
                        actualPrice,
                        savedAmount,
                        hasDiscount,
                      } = calculatePresetPricing(
                        preset.value,
                        priceRatio,
                        discount,
                        usdExchangeRate
                      )
                      return (
                        <Button
                          key={preset.value}
                          variant='outline'
                          aria-pressed={isSelected}
                          className='aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:hover:bg-primary/15 h-auto min-h-16 min-w-0 flex-col items-start justify-start rounded-lg px-2.5 py-2 text-start whitespace-normal sm:min-h-[72px] sm:p-3'
                          onClick={() => onSelectPreset(preset)}
                        >
                          <span className='flex w-full min-w-0 items-start justify-between gap-1'>
                            <span className='flex min-w-0 flex-wrap items-baseline gap-x-1.5'>
                              <span className='min-w-0 text-base font-semibold wrap-anywhere tabular-nums sm:text-lg'>
                                {formatNumber(displayValue)}
                              </span>
                              {hasDiscount && (
                                <>
                                  {' '}
                                  <span className='text-success-emphasis text-xs font-medium'>
                                    {getDiscountLabel(discount, t)}
                                  </span>
                                </>
                              )}
                            </span>
                            {isSelected && (
                              <Check
                                aria-hidden='true'
                                className='text-primary mt-0.5 size-4 shrink-0'
                              />
                            )}
                          </span>
                          {!topupInfo?.enable_bepusdt_topup && (
                            <>
                              {' '}
                              <span className='text-foreground mt-0.5 w-full text-sm leading-normal wrap-anywhere tabular-nums'>
                                {hasDiscount && savedAmount > 0 ? (
                                  <Trans
                                    t={t}
                                    i18nKey='Pay {{amount}} <savings>• Save {{saved}}</savings>'
                                    values={{
                                      amount: formatCurrency(actualPrice),
                                      saved: formatCurrency(savedAmount),
                                    }}
                                    components={{
                                      savings: (
                                        <span className='text-success-emphasis' />
                                      ),
                                    }}
                                  />
                                ) : (
                                  t('Pay {{amount}}', {
                                    amount: formatCurrency(actualPrice),
                                  })
                                )}
                              </span>
                            </>
                          )}
                        </Button>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className='space-y-2.5 sm:space-y-3'>
                <Label htmlFor='topup-amount' className='text-sm font-semibold'>
                  {t('Custom Amount')}
                </Label>
                <Input
                  id='topup-amount'
                  type='number'
                  value={localAmount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  min={minTopup}
                  placeholder={t('Minimum {{amount}}', { amount: minTopup })}
                  className='h-10 text-base tabular-nums @xl/recharge:max-w-xs'
                />
              </div>

              <section
                aria-label={t('Payment Method')}
                className='border-border flex min-w-0 flex-col gap-3 border-t pt-4'
              >
                <div className='flex flex-col gap-2.5'>
                  <h3 className='text-sm font-semibold'>
                    {t('Payment Method')}
                  </h3>
                  <dl
                    aria-busy={calculating}
                    className='bg-muted/60 grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-baseline gap-x-3 rounded-lg px-3 py-2.5'
                  >
                    <dt className='text-foreground text-sm font-medium wrap-anywhere'>
                      {t('Amount to pay:')}
                    </dt>
                    <dd className='min-w-0 justify-self-end text-end text-lg leading-tight font-semibold wrap-anywhere tabular-nums'>
                      {calculating ? (
                        <Skeleton className='h-5 w-16 max-w-full' />
                      ) : (
                        <>
                          {formatCurrency(paymentAmount)}
                          {paymentCurrency && ` ${paymentCurrency}`}
                        </>
                      )}
                    </dd>
                  </dl>
                </div>
                {hasStandardPaymentMethods ? (
                  <div className='grid grid-cols-1 gap-2 @xs/recharge:grid-cols-2'>
                    {topupInfo?.pay_methods?.map((method) => {
                      const minTopup = Math.max(
                        method.min_topup || 0,
                        getMinTopupAmount(topupInfo, method.type)
                      )
                      const disabled = minTopup > topupAmount
                      const isLoading = paymentLoading === method.type
                      const disabledReason = disabled
                        ? t('Minimum topup amount: {{amount}}', {
                            amount: minTopup,
                          })
                        : undefined
                      const disabledLabel = disabled
                        ? `${t('Minimum:')} ${minTopup}`
                        : undefined

                      const button = (
                        <Button
                          key={method.type}
                          variant='outline'
                          onClick={() => onPaymentMethodSelect(method)}
                          disabled={disabled || !!paymentLoading}
                          aria-busy={isLoading}
                          title={disabledReason}
                          aria-label={
                            disabledReason
                              ? `${method.name}. ${disabledReason}`
                              : method.name
                          }
                          className={cn(
                            paymentChannelClassName,
                            disabled &&
                              'disabled:bg-muted/45 disabled:text-muted-foreground disabled:opacity-100'
                          )}
                        >
                          {isLoading ? (
                            <Loader2
                              aria-hidden='true'
                              className='size-4 animate-spin'
                            />
                          ) : (
                            getPaymentIcon(
                              method.type,
                              'h-4 w-4',
                              method.icon,
                              method.name
                            )
                          )}
                          <span className='flex min-w-0 flex-col items-start gap-0.5'>
                            <span className='max-w-full wrap-anywhere'>
                              {method.name}
                            </span>
                            {disabledLabel && (
                              <span className='text-muted-foreground max-w-full text-xs font-normal wrap-anywhere'>
                                {disabledLabel}
                              </span>
                            )}
                          </span>
                        </Button>
                      )

                      return disabled ? (
                        <TooltipProvider key={method.type}>
                          <Tooltip>
                            <TooltipTrigger render={button} />
                            <TooltipContent>{disabledReason}</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        button
                      )
                    })}
                  </div>
                ) : null}
                {!hasStandardPaymentMethods && !hasWaffoPaymentMethods && (
                  <Alert>
                    <AlertDescription>
                      {t(
                        'No payment methods available. Please contact administrator.'
                      )}
                    </AlertDescription>
                  </Alert>
                )}
                {enableWaffoTopup &&
                  hasWaffoPaymentMethods &&
                  onWaffoMethodSelect && (
                    <div className='space-y-2.5 sm:space-y-3'>
                      <h4 className='text-muted-foreground text-xs font-medium'>
                        {t('Waffo Payment')}
                      </h4>
                      <div className='grid grid-cols-1 gap-2 @xs/recharge:grid-cols-2'>
                        {waffoPayMethods?.map((method, index) => {
                          const loadingKey = `waffo-${index}`
                          const methodKey = `${method.payMethodType ?? 'unknown'}-${method.payMethodName ?? method.name}`
                          const waffoMin = waffoMinTopup || 0
                          const belowMin = waffoMin > topupAmount
                          const isLoading = paymentLoading === loadingKey
                          const disabledReason = belowMin
                            ? t('Minimum topup amount: {{amount}}', {
                                amount: waffoMin,
                              })
                            : undefined
                          const disabledLabel = belowMin
                            ? `${t('Minimum:')} ${waffoMin}`
                            : undefined

                          let methodIcon = getPaymentIcon('waffo')
                          if (isLoading) {
                            methodIcon = (
                              <Loader2
                                aria-hidden='true'
                                className='size-4 animate-spin'
                              />
                            )
                          } else if (method.icon) {
                            methodIcon = (
                              <img
                                src={method.icon}
                                alt={method.name}
                                className='h-4 w-4 object-contain'
                              />
                            )
                          }

                          const button = (
                            <Button
                              key={methodKey}
                              variant='outline'
                              onClick={() => onWaffoMethodSelect(method, index)}
                              disabled={belowMin || !!paymentLoading}
                              aria-busy={isLoading}
                              title={disabledReason}
                              aria-label={
                                disabledReason
                                  ? `${method.name}. ${disabledReason}`
                                  : method.name
                              }
                              className={cn(
                                paymentChannelClassName,
                                belowMin &&
                                  'disabled:bg-muted/45 disabled:text-muted-foreground disabled:opacity-100'
                              )}
                            >
                              {methodIcon}
                              <span className='flex min-w-0 flex-col items-start gap-0.5'>
                                <span className='max-w-full wrap-anywhere'>
                                  {method.name}
                                </span>
                                {disabledLabel && (
                                  <span className='text-muted-foreground max-w-full text-xs font-normal wrap-anywhere'>
                                    {disabledLabel}
                                  </span>
                                )}
                              </span>
                            </Button>
                          )

                          return belowMin ? (
                            <TooltipProvider key={methodKey}>
                              <Tooltip>
                                <TooltipTrigger render={button} />
                                <TooltipContent>
                                  {disabledReason}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          ) : (
                            button
                          )
                        })}
                      </div>
                    </div>
                  )}
              </section>
            </>
          )}
        </div>
      ) : (
        <Alert>
          <AlertDescription>
            {t(
              'Online topup is not enabled. Please use redemption code or contact administrator.'
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Creem Products Section */}
      {enableCreemTopup &&
        Array.isArray(creemProducts) &&
        creemProducts.length > 0 &&
        onCreemProductSelect && (
          <div className='space-y-2.5 border-t pt-4 sm:space-y-3 sm:pt-6'>
            <h3 className='text-sm font-semibold'>{t('Creem Payment')}</h3>
            <CreemProductsSection
              products={creemProducts}
              onProductSelect={onCreemProductSelect}
            />
          </div>
        )}

      {/* Redemption Code Section */}
      {redemptionEnabled ? (
        <div className='border-border space-y-2.5 border-t pt-4 sm:space-y-3'>
          <div className='flex items-center gap-2'>
            <IconBadge size='xs'>
              <Gift />
            </IconBadge>
            <Label htmlFor='redemption-code' className='text-sm font-semibold'>
              {t('Have a Code?')}
            </Label>
          </div>
          <div className='flex min-w-0 flex-wrap items-center gap-2'>
            <Input
              id='redemption-code'
              value={redemptionCode}
              onChange={(e) => onRedemptionCodeChange(e.target.value)}
              placeholder={t('Enter your redemption code')}
              className='h-9 min-w-0 flex-1 basis-44'
            />
            <Button
              onClick={onRedeem}
              disabled={redeeming}
              variant='outline'
              className='h-auto min-h-9 max-w-full px-4 py-1 whitespace-normal'
            >
              {redeeming && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
              {t('Redeem')}
            </Button>
          </div>
          {topupLink && (
            <p className='text-muted-foreground text-xs'>
              {t('Need a redemption code?')}{' '}
              <a
                href={topupLink}
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex items-center gap-1 underline-offset-4 hover:underline'
              >
                {t('Get one here')}
                <ExternalLink className='h-3 w-3' />
              </a>
            </p>
          )}
        </div>
      ) : (
        <Alert className='border-t'>
          <AlertDescription>
            {t(
              'Redemption codes are disabled until the administrator confirms compliance terms.'
            )}
          </AlertDescription>
        </Alert>
      )}
    </TitledCard>
  )
}
