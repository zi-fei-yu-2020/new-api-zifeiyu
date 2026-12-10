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
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Globe,
  Pencil,
  Plug,
  Trash2,
  TriangleAlert,
  Users,
} from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import type { TaskPluginOption } from '@/features/channels/api'
import { PluginScopeSummary } from '@/features/task-plugins/components/plugin-scope-summary'
import {
  RequestPluginIconTile,
  RequestPluginRunLine,
} from '@/features/task-plugins/components/request-plugin-summary'
import { localizedPluginName } from '@/features/task-plugins/lib/plugin-name'
import { pluginScopeNeedsReview } from '@/features/task-plugins/lib/plugin-scope'
import type { RequestPluginInstance } from '@/features/task-plugins/types'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber } from '@/lib/format'

export function RequestRuleList(props: {
  instances: RequestPluginInstance[]
  plugins: TaskPluginOption[]
  pluginsLoaded: boolean
  busy: boolean
  onMove: (index: number, offset: -1 | 1) => void
  onEnable: (index: number, enabled: boolean) => void
  onEdit: (instance: RequestPluginInstance) => void
  onDelete: (instance: RequestPluginInstance) => void
}) {
  const { t, i18n } = useTranslation()
  const titleId = useId()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const pluginsByKey = new Map(
    props.plugins.map((plugin) => [plugin.key, plugin])
  )

  return (
    <section
      className='@container min-w-0 space-y-4'
      aria-label={t('Request processing')}
    >
      <div className='bg-muted/45 border-border rounded-xl border p-3.5 @lg:p-4'>
        <h3 className='text-base font-semibold' id={titleId}>
          {t('When it runs')}
        </h3>
        <ol
          role='list'
          aria-labelledby={titleId}
          className='mt-3 flex min-w-0 flex-col gap-3 @2xl:flex-row @2xl:items-stretch'
        >
          <li className='flex min-w-0 flex-1 items-center gap-2.5'>
            <span className='text-muted-foreground grid size-6 shrink-0 place-items-center'>
              <Globe aria-hidden='true' className='size-4' />
            </span>
            <span className='min-w-0 flex-1 text-sm leading-snug font-medium wrap-anywhere'>
              {t('All requests')}
              <span className='text-muted-foreground mt-0.5 block text-xs font-normal'>
                {t('Where the plugin suggests')}
              </span>
            </span>
            <ArrowRight
              aria-hidden='true'
              className='text-muted-foreground size-4 shrink-0 rotate-90 @2xl:rotate-0 @2xl:rtl:rotate-180'
            />
          </li>
          <li className='flex min-w-0 flex-1 items-center gap-2.5'>
            <span className='text-muted-foreground grid size-6 shrink-0 place-items-center'>
              <Users aria-hidden='true' className='size-4' />
            </span>
            <span className='min-w-0 flex-1 text-sm leading-snug font-medium wrap-anywhere'>
              {t('Chosen groups')}
            </span>
            <ArrowRight
              aria-hidden='true'
              className='text-muted-foreground size-4 shrink-0 rotate-90 @2xl:rotate-0 @2xl:rtl:rotate-180'
            />
          </li>
          <li className='flex min-w-0 flex-1 items-center gap-2.5'>
            <span className='text-muted-foreground grid size-6 shrink-0 place-items-center'>
              <Plug aria-hidden='true' className='size-4' />
            </span>
            <span className='min-w-0 text-sm leading-snug font-medium wrap-anywhere'>
              {t('Channels that add it')}
            </span>
          </li>
        </ol>
        <p className='text-secondary-foreground mt-3 max-w-prose text-sm leading-relaxed'>
          {t(
            "Instances run from top to bottom. Those for all requests run first, then those for the request's group, then those a channel adds."
          )}
        </p>
      </div>

      <ol
        role='list'
        aria-label={t('Order')}
        className='border-border bg-card divide-border divide-y rounded-xl border'
      >
        {props.instances.map((instance, index) => (
          <li key={instance.id} className='min-w-0'>
            <RequestRuleRow
              instance={instance}
              plugin={pluginsByKey.get(instance.plugin)}
              pluginsLoaded={props.pluginsLoaded}
              order={formatNumber(index + 1, locale)}
              busy={props.busy}
              first={index === 0}
              last={index === props.instances.length - 1}
              onMove={(offset) => props.onMove(index, offset)}
              onEnable={(enabled) => props.onEnable(index, enabled)}
              onEdit={() => props.onEdit(instance)}
              onDelete={() => props.onDelete(instance)}
            />
          </li>
        ))}
      </ol>
    </section>
  )
}

function RequestRuleRow(props: {
  instance: RequestPluginInstance
  plugin?: TaskPluginOption
  pluginsLoaded: boolean
  order: string
  busy: boolean
  first: boolean
  last: boolean
  onMove: (offset: -1 | 1) => void
  onEnable: (enabled: boolean) => void
  onEdit: () => void
  onDelete: () => void
}) {
  const { t, i18n } = useTranslation()
  const titleId = useId()
  const { instance, plugin } = props
  const needsReview = pluginScopeNeedsReview(instance, plugin)
  let scope = t('Channels only')
  if (instance.plugin_scope) scope = t('Where the plugin suggests')
  else if (instance.global) scope = t('All requests')
  else if (instance.groups.length > 0) scope = t('Chosen groups')

  return (
    <article
      aria-labelledby={titleId}
      className='grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-3 px-3 py-4 @lg:px-4 @3xl:grid-cols-[auto_minmax(0,1.12fr)_minmax(0,1fr)]'
    >
      <div className='border-border row-span-3 flex w-8 flex-col items-center gap-1.5 border-e pe-1 @lg:w-9 @3xl:row-span-2'>
        <span className='text-muted-foreground grid min-h-6 w-full place-items-center text-xs font-semibold wrap-anywhere tabular-nums'>
          {props.order}
        </span>
        <div className='flex flex-col items-center'>
          <Button
            variant='ghost'
            size='icon-sm'
            disabled={props.busy || props.first}
            aria-label={t('Move {{name}} up', { name: instance.name })}
            onClick={() => props.onMove(-1)}
          >
            <ArrowUp aria-hidden='true' />
          </Button>
          <Button
            variant='ghost'
            size='icon-sm'
            disabled={props.busy || props.last}
            aria-label={t('Move {{name}} down', { name: instance.name })}
            onClick={() => props.onMove(1)}
          >
            <ArrowDown aria-hidden='true' />
          </Button>
        </div>
      </div>

      <div className='min-w-0'>
        <div className='flex min-w-0 items-start gap-2.5'>
          <RequestPluginIconTile plugin={plugin ?? { key: instance.plugin }} />
          <div className='min-w-0 space-y-1'>
            <h4
              id={titleId}
              className='text-base leading-snug font-semibold tracking-tight wrap-anywhere'
            >
              {instance.name}
            </h4>
            <p className='text-muted-foreground text-xs leading-snug wrap-anywhere'>
              {plugin
                ? localizedPluginName(plugin, i18n.language)
                : instance.plugin}
            </p>
            {plugin && Boolean(plugin.transform_hooks?.length) && (
              <RequestPluginRunLine plugin={plugin} />
            )}
            {!plugin && props.pluginsLoaded && (
              <Badge
                variant='warning'
                className='bg-warning/15 h-auto max-w-full wrap-anywhere whitespace-normal'
              >
                <TriangleAlert aria-hidden='true' className='shrink-0' />
                {t('Plugin disabled')}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className='border-border col-start-2 min-w-0 space-y-2 border-t pt-2.5 @3xl:col-start-3 @3xl:row-span-2 @3xl:border-s @3xl:border-t-0 @3xl:ps-4 @3xl:pt-0'>
        <dl className='min-w-0 space-y-1'>
          <dt className='text-muted-foreground text-xs'>{t('Applies to')}</dt>
          <dd className='text-sm font-medium wrap-anywhere'>{scope}</dd>
          {!instance.global &&
            !instance.plugin_scope &&
            instance.groups.length > 0 && (
              <dd className='font-mono text-sm leading-relaxed wrap-anywhere'>
                {instance.groups.join(', ')}
              </dd>
            )}
        </dl>
        {instance.plugin_scope ? (
          <PluginScopeSummary
            scope={instance.plugin_scope}
            className='leading-relaxed'
          />
        ) : (
          <p className='text-secondary-foreground text-sm leading-relaxed wrap-anywhere'>
            {instance.models?.length
              ? t('Models: {{models}}', { models: instance.models.join(', ') })
              : t('All models')}
          </p>
        )}
        {needsReview && (
          <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5'>
            <Badge
              variant='warning'
              className='bg-warning/15 h-auto max-w-full wrap-anywhere whitespace-normal'
            >
              {t('Plugin changed where it runs')}
            </Badge>
            <Button
              variant='link'
              size='sm'
              className='h-auto max-w-full px-0 py-1 wrap-anywhere whitespace-normal'
              disabled={props.busy}
              onClick={props.onEdit}
            >
              {t('Review')}
            </Button>
          </div>
        )}
      </div>
      <div className='border-border col-start-2 flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t pt-2'>
        <span className='text-muted-foreground flex min-w-0 items-center gap-2 text-xs'>
          <Switch
            checked={instance.enabled}
            disabled={props.busy}
            aria-label={t('Enable {{name}}', { name: instance.name })}
            onCheckedChange={props.onEnable}
          />
          <span aria-hidden='true' className='wrap-anywhere'>
            {instance.enabled ? t('Enabled') : t('Disabled')}
          </span>
        </span>
        <div className='ms-auto flex items-center gap-1'>
          <Button
            variant='ghost'
            size='icon-sm'
            disabled={props.busy}
            aria-label={t('Edit {{name}}', { name: instance.name })}
            onClick={props.onEdit}
          >
            <Pencil aria-hidden='true' />
          </Button>
          <Button
            variant='ghost'
            size='icon-sm'
            disabled={props.busy}
            aria-label={t('Delete {{name}}', { name: instance.name })}
            onClick={props.onDelete}
          >
            <Trash2 aria-hidden='true' />
          </Button>
        </div>
      </div>
    </article>
  )
}
