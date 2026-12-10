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
import { flexRender, type Row } from '@tanstack/react-table'
import { ArrowUpRight } from 'lucide-react'
import { memo } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { resolveLocalizedText } from '@/lib/localized-text'

import type { PluginKind } from '../lib/plugin-kinds'
import { localizedPluginName } from '../lib/plugin-name'
import { resolvePluginParts } from '../lib/plugin-parts'
import { REQUEST_PLUGIN_STAGE_LABELS } from '../lib/request-plugins'
import type { MarketplaceRevokedEntry, TaskPluginListItem } from '../types'
import { PluginIcon } from './plugin-icon'
import { PluginPartsBadges } from './plugin-parts-badges'
import { PluginWebsiteLink } from './plugin-website-link'
import { RevokedPluginWarning } from './revoked-plugin-warning'

const MAX_VISIBLE_MODELS = 4

/** The shelf and table share the same state, source, and management cells. */
function PluginCardComponent({
  row,
  kind,
  revoked,
  onDetails,
}: {
  row: Row<TaskPluginListItem>
  kind: PluginKind
  revoked?: MarketplaceRevokedEntry
  onDetails: (plugin: TaskPluginListItem) => void
}) {
  const { t, i18n } = useTranslation()
  const plugin = row.original
  const name = localizedPluginName(plugin.meta, i18n.language)
  const description = resolveLocalizedText(
    plugin.meta.description,
    i18n.language
  )
  const models = plugin.meta.models ?? []
  const parts = resolvePluginParts(plugin)
  const hiddenModels = models.slice(MAX_VISIBLE_MODELS)
  const stages = plugin.transform_hooks ?? []

  const renderCell = (id: string) => {
    const cell = row.getAllCells().find((entry) => entry.column.id === id)
    if (!cell || !cell.column.columnDef.cell) return null
    return flexRender(cell.column.columnDef.cell, cell.getContext())
  }

  const labelClass = 'text-muted-foreground text-xs'

  return (
    <div className='flex h-full min-w-0 flex-col'>
      <div className='border-border bg-secondary/35 border-b px-3.5 pt-3.5 pb-3'>
        <div className='flex min-w-0 items-start gap-2.5'>
          <span className='border-border bg-card grid size-10 shrink-0 place-items-center rounded-lg border'>
            <PluginIcon
              plugin={{ ...plugin.meta, hasIcon: plugin.has_icon }}
              size={23}
            />
          </span>
          <div className='min-w-0 flex-1'>
            <Button
              type='button'
              variant='link'
              className='text-foreground h-auto max-w-full justify-start gap-1.5 px-0 py-0.5 text-start text-base leading-snug font-semibold tracking-tight wrap-anywhere whitespace-normal'
              onClick={() => onDetails(plugin)}
            >
              <span className='min-w-0'>{name}</span>
              <ArrowUpRight
                aria-hidden='true'
                className='text-muted-foreground size-3.5'
              />
            </Button>
            <div className='text-muted-foreground mt-0.5 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-xs wrap-anywhere'>
              <span className='min-w-0'>{plugin.meta.key}</span>
              <span
                className='text-secondary-foreground min-w-0 font-medium'
                aria-label={`${t('Active version')} ${plugin.meta.version}`}
              >
                {plugin.meta.version ? `v${plugin.meta.version}` : '?'}
              </span>
            </div>
          </div>
          {renderCell('actions')}
        </div>
      </div>

      <div className='flex min-w-0 flex-1 flex-col gap-3 px-3.5 py-3'>
        <div className='flex min-w-0 flex-wrap items-start gap-1.5 [&_[data-slot=badge]]:h-auto [&_[data-slot=badge]]:max-w-full [&_[data-slot=badge]]:wrap-anywhere [&_[data-slot=badge]]:whitespace-normal'>
          {renderCell('source')}
          <PluginPartsBadges
            task={kind !== 'task' && parts.task}
            provider={kind !== 'provider' && parts.provider}
            login={parts.login}
            transform={kind !== 'transform' && parts.transform}
          />
        </div>

        <PluginWebsiteLink website={plugin.meta.website} />
        <RevokedPluginWarning entry={revoked} />

        {description && (
          <p className='text-secondary-foreground line-clamp-2 text-sm leading-relaxed wrap-anywhere'>
            {description}
          </p>
        )}

        {kind === 'transform' && (
          <dl className='min-w-0 space-y-1.5'>
            <dt className={labelClass}>{t('When it runs')}</dt>
            <dd className='flex min-w-0 flex-wrap gap-1'>
              {stages.length > 0 ? (
                stages.map((stage) => (
                  <Badge
                    key={stage}
                    variant='outline'
                    className='h-auto max-w-full font-normal wrap-anywhere whitespace-normal'
                  >
                    {t(REQUEST_PLUGIN_STAGE_LABELS[stage] ?? stage)}
                  </Badge>
                ))
              ) : (
                <span className={labelClass}>{t('Not declared')}</span>
              )}
            </dd>
          </dl>
        )}

        {kind !== 'transform' && models.length > 0 && (
          <dl className='min-w-0 space-y-1.5'>
            <dt className={labelClass}>{t('Models')}</dt>
            <dd className='flex min-w-0 flex-wrap gap-1'>
              {models.slice(0, MAX_VISIBLE_MODELS).map((model) => (
                <Badge
                  key={model}
                  variant='outline'
                  className='max-w-full font-mono font-normal'
                  title={model}
                >
                  <span className='min-w-0 truncate'>{model}</span>
                </Badge>
              ))}
              {hiddenModels.length > 0 && (
                <Badge
                  variant='secondary'
                  className='font-normal'
                  title={hiddenModels.join(', ')}
                >
                  +{hiddenModels.length}
                </Badge>
              )}
            </dd>
          </dl>
        )}
      </div>

      <div className='border-border bg-muted/35 mt-auto flex min-w-0 flex-wrap items-end justify-between gap-x-3 gap-y-2 border-t px-3.5 py-2.5'>
        <div className='min-w-0 space-y-1'>
          <p className={labelClass}>{t('Runtime status')}</p>
          {renderCell('runtime')}
        </div>
        <div className='ms-auto flex min-w-0 flex-wrap items-center gap-2'>
          <span className={labelClass}>{t('Enabled')}</span>
          {renderCell('enabled')}
        </div>
      </div>
    </div>
  )
}

export const PluginCard = memo(PluginCardComponent)
