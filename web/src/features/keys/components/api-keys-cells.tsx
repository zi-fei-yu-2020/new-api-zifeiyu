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
import { Check, ChevronDown, Copy, KeyRound, Loader2 } from 'lucide-react'
import { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { BadgeCell } from '@/components/data-table'
import { MaskedValueTrigger } from '@/components/masked-value-display'
import { StatusBadge } from '@/components/status-badge'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { copyToClipboard } from '@/lib/copy-to-clipboard'

import type { ApiKey } from '../types'
import { useApiKeys } from './api-keys-provider'

export function ApiKeyCell({ apiKey }: { apiKey: ApiKey }) {
  const { t } = useTranslation()
  const {
    resolveRealKey,
    resolvedKeys,
    loadingKeys,
    copiedKeyId,
    markKeyCopied,
  } = useApiKeys()
  const [popoverOpen, setPopoverOpen] = useState(false)

  const isLoading = !!loadingKeys[apiKey.id]
  const resolvedFullKey = resolvedKeys[apiKey.id]
  const isCopied = copiedKeyId === apiKey.id
  const maskedKey = `sk-${apiKey.key}`

  const handlePopoverOpen = useCallback(
    (open: boolean) => {
      setPopoverOpen(open)
      if (open && !resolvedFullKey) {
        resolveRealKey(apiKey.id)
      }
    },
    [resolvedFullKey, resolveRealKey, apiKey.id]
  )

  const handleCopy = useCallback(async () => {
    const realKey = resolvedFullKey || (await resolveRealKey(apiKey.id))
    if (!realKey) return

    const ok = await copyToClipboard(realKey)
    if (ok) markKeyCopied(apiKey.id)
  }, [resolvedFullKey, resolveRealKey, apiKey.id, markKeyCopied])

  let copyIcon = <Copy className='size-3.5' />
  let copyTooltip = t('Copy API key')
  if (isLoading) {
    copyIcon = <Loader2 className='size-3.5 animate-spin' />
    copyTooltip = t('Loading...')
  } else if (isCopied) {
    copyIcon = <Check className='text-foreground size-3.5' />
    copyTooltip = t('Copied!')
  }

  return (
    <div className='border-border bg-muted/45 flex w-full min-w-0 items-center rounded-md border [contain:inline-size]'>
      <Popover open={popoverOpen} onOpenChange={handlePopoverOpen}>
        <PopoverTrigger
          render={
            <MaskedValueTrigger
              className='text-foreground hover:bg-accent/70 aria-expanded:bg-accent/70 h-8 flex-1 gap-1.5 rounded-e-none px-2'
              title={maskedKey}
            />
          }
        >
          <KeyRound
            className='text-muted-foreground size-3.5'
            aria-hidden='true'
          />
          <span className='truncate font-mono'>{maskedKey}</span>
        </PopoverTrigger>
        <PopoverContent className='w-80 max-w-[90vw] p-3' align='start'>
          <div className='space-y-2'>
            <p className='text-muted-foreground font-mono text-xs tracking-wider uppercase'>
              {t('Full API Key')}
            </p>
            {isLoading ? (
              <div className='flex items-center gap-2 py-2'>
                <Loader2 className='size-3.5 animate-spin' />
                <span className='text-muted-foreground text-xs'>
                  {t('Loading...')}
                </span>
              </div>
            ) : (
              <input
                readOnly
                value={resolvedFullKey || maskedKey}
                autoFocus
                onFocus={(e) => e.target.select()}
                className='bg-muted border-input focus-visible:border-ring focus-visible:ring-ring w-full min-w-0 rounded-md border px-3 py-2 font-mono text-xs outline-hidden focus-visible:ring-1'
              />
            )}
          </div>
        </PopoverContent>
      </Popover>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant='ghost'
              size='icon'
              className='border-border text-muted-foreground size-8 rounded-s-none border-s'
              aria-label={copyTooltip}
              onClick={handleCopy}
              disabled={isLoading}
            />
          }
        >
          {copyIcon}
        </TooltipTrigger>
        <TooltipContent>{copyTooltip}</TooltipContent>
      </Tooltip>
    </div>
  )
}

type ApiKeyRestrictionProps = {
  apiKey: ApiKey
  detailsTrigger?: 'hover' | 'click'
}

export function ModelLimitsCell(props: ApiKeyRestrictionProps) {
  const { t } = useTranslation()
  const models = props.apiKey.model_limits_enabled
    ? (props.apiKey.model_limits || '').split(',').filter(Boolean)
    : []

  return (
    <ApiKeyRestrictionCell
      items={models}
      label={t('{{count}} models', { count: models.length })}
      title={t('Models')}
      emptyLabel={t('Unlimited')}
      detailsTrigger={props.detailsTrigger}
    />
  )
}

export function IpRestrictionsCell(props: ApiKeyRestrictionProps) {
  const { t } = useTranslation()
  const ips = (props.apiKey.allow_ips || '')
    .split('\n')
    .map((ip) => ip.trim())
    .filter(Boolean)

  return (
    <ApiKeyRestrictionCell
      items={ips}
      label={t('{{count}} IP(s)', { count: ips.length })}
      title={t('IP Restriction')}
      emptyLabel={t('No restriction')}
      detailsTrigger={props.detailsTrigger}
    />
  )
}

function ApiKeyRestrictionCell(props: {
  items: string[]
  label: string
  title: string
  emptyLabel: string
  detailsTrigger?: 'hover' | 'click'
}) {
  if (!props.items.length && props.detailsTrigger !== 'click') {
    return (
      <StatusBadge
        label={props.emptyLabel}
        variant='neutral'
        type='text'
        copyable={false}
      />
    )
  }

  const details = (
    <div className='max-h-[200px] space-y-1 overflow-y-auto text-xs'>
      {props.items.map((item) => (
        <div key={item} className='font-mono break-all'>
          {item}
        </div>
      ))}
    </div>
  )

  if (props.detailsTrigger === 'click') {
    return (
      <div className='row-span-2 grid min-w-0 grid-rows-subgrid'>
        <dt className='text-muted-foreground wrap-anywhere'>{props.title}</dt>
        <dd className='min-w-0'>
          {props.items.length > 0 ? (
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant='outline'
                    size='sm'
                    aria-label={`${props.title}: ${props.label}`}
                    className='h-auto min-h-8 max-w-full justify-start gap-1 px-2 py-1 text-left text-xs whitespace-normal'
                  />
                }
              >
                <span className='min-w-0 wrap-anywhere'>{props.label}</span>
                <ChevronDown
                  className='text-muted-foreground size-3'
                  aria-hidden='true'
                />
              </PopoverTrigger>
              <PopoverContent
                align='start'
                className='max-w-[calc(100vw-2rem)] p-3'
              >
                <PopoverTitle className='mb-2 text-xs font-semibold'>
                  {props.title}
                </PopoverTitle>
                {details}
              </PopoverContent>
            </Popover>
          ) : (
            <span className='block py-1.5 wrap-anywhere'>
              {props.emptyLabel}
            </span>
          )}
        </dd>
      </div>
    )
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <BadgeCell
            tabIndex={0}
            className='focus-visible:outline-ring ml-0 w-fit cursor-help rounded-md focus-visible:outline-2 focus-visible:outline-offset-2'
          />
        }
      >
        <StatusBadge label={props.label} variant='neutral' copyable={false} />
      </TooltipTrigger>
      <TooltipContent side='top' className='p-3'>
        {details}
      </TooltipContent>
    </Tooltip>
  )
}
