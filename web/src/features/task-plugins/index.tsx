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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { CircleHelp, LibraryBig, Store, Upload } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { SectionPageLayout } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { NodeSyncIndicator } from '@/features/system-info/components/node-sync-indicator'
import { useMediaQuery } from '@/hooks/use-media-query'
import { handleServerError } from '@/lib/handle-server-error'
import { cn } from '@/lib/utils'

import {
  getTaskPluginEnabledOption,
  listTaskPlugins,
  setTaskPluginEnabledOption,
} from './api'
import { MarketplacePanel } from './components/marketplace-panel'
import { PluginDetailSheet } from './components/plugin-detail-sheet'
import { PluginsTable } from './components/plugins-table'
import { UploadDialog } from './components/upload-dialog'
import type { PluginKind } from './lib/plugin-kinds'
import { localizedPluginName } from './lib/plugin-name'
import type { TaskPluginListItem } from './types'

const route = getRouteApi('/_authenticated/task-plugins/')

export function TaskPlugins() {
  const { t, i18n } = useTranslation()
  const fixedContent = !useMediaQuery('(max-height: 560px)')
  const queryClient = useQueryClient()
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const [detail, setDetail] = useState<TaskPluginListItem | null>(null)
  const [tab, setTab] = useState('installed')
  const [uploadKey, setUploadKey] = useState<string | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [confirmDisable, setConfirmDisable] = useState(false)
  const enabledQuery = useQuery({
    queryKey: ['task-plugin-enabled'],
    queryFn: getTaskPluginEnabledOption,
  })
  const pluginsQuery = useQuery({
    queryKey: ['task-plugins'],
    queryFn: listTaskPlugins,
  })
  const enabledMutation = useMutation({
    mutationFn: setTaskPluginEnabledOption,
    onSuccess: (_, enabled) => {
      queryClient.setQueryData(['task-plugin-enabled'], enabled)
      toast.success(t('Plugin setting updated'))
    },
    onError: (error) => handleServerError(error),
  })
  const setKind = (kind: PluginKind) =>
    void navigate({ search: (prev) => ({ ...prev, kind }) })
  const openUpload = (key?: string) => {
    setUploadKey(key ?? null)
    setUploadOpen(true)
  }
  return (
    <>
      <SectionPageLayout fixedContent={fixedContent} stackActionsOnMobile>
        <SectionPageLayout.Title>{t('Plugins')}</SectionPageLayout.Title>
        <SectionPageLayout.Actions>
          <NodeSyncIndicator
            topics={['plugins', 'options']}
            pluginNames={Object.fromEntries(
              (pluginsQuery.data ?? []).map((plugin) => [
                plugin.meta.key,
                localizedPluginName(plugin.meta, i18n.language),
              ])
            )}
          />
          <div className='bg-card border-border flex max-w-full min-w-0 items-center gap-2 rounded-lg border px-2.5 py-0.5'>
            <Switch
              id='task-plugin-enabled-switch'
              checked={enabledQuery.data ?? false}
              disabled={enabledQuery.isLoading || enabledMutation.isPending}
              onCheckedChange={(checked) => {
                if (checked) enabledMutation.mutate(true)
                else setConfirmDisable(true)
              }}
            />
            <Label
              htmlFor='task-plugin-enabled-switch'
              className='min-w-0 text-xs font-medium wrap-anywhere'
            >
              {t('Enable plugins')}
            </Label>
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('Built-in and custom plugins')}
                  />
                }
              >
                <CircleHelp className='text-muted-foreground' />
              </PopoverTrigger>
              <PopoverContent
                align='end'
                className='w-80 max-w-[calc(100vw-2rem)]'
              >
                <div className='space-y-2 text-sm'>
                  <p className='font-medium'>{t('Enable plugins')}</p>
                  <p className='text-muted-foreground'>
                    {t(
                      'Turn this off to stop plugin tasks and channels. Request processing keeps running.'
                    )}
                  </p>
                  <p className='font-medium'>
                    {t('Built-in and custom plugins')}
                  </p>
                  <p className='text-muted-foreground'>
                    {t(
                      'A custom version replaces the built-in plugin of the same name. Deleting or turning off the custom version brings the built-in one back.'
                    )}
                  </p>
                </div>
              </PopoverContent>
            </Popover>
          </div>
          {tab === 'installed' && (
            <Button
              className='h-auto min-h-8 max-w-full py-1.5 wrap-anywhere whitespace-normal'
              onClick={() => openUpload()}
            >
              <Upload />
              {t('Upload plugin')}
            </Button>
          )}
        </SectionPageLayout.Actions>
        <SectionPageLayout.Content>
          <Tabs
            value={tab}
            onValueChange={setTab}
            className={cn(
              'flex min-w-0 flex-col gap-4 sm:gap-5',
              fixedContent && 'h-full min-h-0'
            )}
          >
            <TabsList variant='line' className='shrink-0 sm:gap-4'>
              <TabsTrigger
                value='installed'
                className='min-w-0 wrap-anywhere whitespace-normal sm:flex-none'
              >
                <LibraryBig aria-hidden='true' />
                {t('Installed')}
              </TabsTrigger>
              <TabsTrigger
                value='marketplace'
                className='min-w-0 wrap-anywhere whitespace-normal sm:flex-none'
              >
                <Store aria-hidden='true' />
                {t('Marketplace')}
              </TabsTrigger>
            </TabsList>
            <TabsContent
              value='installed'
              className='@container min-h-0 min-w-0 flex-1'
            >
              <PluginsTable
                kind={search.kind}
                fixedHeight={fixedContent}
                onKindChange={setKind}
                onDetails={setDetail}
                onUpload={(key) => openUpload(key)}
              />
            </TabsContent>
            <TabsContent value='marketplace' className='min-h-0 min-w-0 flex-1'>
              <MarketplacePanel
                kind={search.kind}
                fixedHeight={fixedContent}
                onKindChange={setKind}
              />
            </TabsContent>
          </Tabs>
        </SectionPageLayout.Content>
      </SectionPageLayout>
      <PluginDetailSheet
        key={detail?.meta.key ?? ''}
        plugin={detail}
        onOpenChange={(open) => {
          if (!open) setDetail(null)
        }}
      />
      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        initialKey={uploadKey ?? undefined}
      />
      <ConfirmDialog
        open={confirmDisable}
        onOpenChange={setConfirmDisable}
        title={t('Turn off plugin tasks and channels?')}
        desc={
          <div className='space-y-2'>
            <p>
              {t(
                'Plugin tasks and channels stop at once. Unfinished tasks end when they time out. Request processing keeps running.'
              )}
            </p>
            <ul className='list-disc pl-5'>
              {(pluginsQuery.data ?? [])
                .filter((plugin) => plugin.source === 'override')
                .map((plugin) => (
                  <li key={plugin.meta.key}>
                    {localizedPluginName(plugin.meta, i18n.language)} (
                    {plugin.meta.key}):{' '}
                    {t('{{channels}} channels, {{tasks}} in-flight tasks', {
                      channels: plugin.channel_count,
                      tasks: plugin.in_flight_count,
                    })}
                  </li>
                ))}
            </ul>
          </div>
        }
        destructive
        handleConfirm={() =>
          enabledMutation.mutate(false, {
            onSuccess: () => setConfirmDisable(false),
          })
        }
        confirmText={t('Disable')}
      />
    </>
  )
}
