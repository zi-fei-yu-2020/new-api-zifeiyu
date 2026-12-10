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
import { Play, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { SectionPageLayout } from '@/components/layout'
import { LoadingState } from '@/components/loading-state'
import { Button } from '@/components/ui/button'
import { getEnabledModels, getGroups } from '@/features/channels/api'
import { NodeSyncIndicator } from '@/features/system-info/components/node-sync-indicator'
import {
  listRequestPluginInstances,
  listRequestPluginOptions,
  saveRequestPluginInstances,
} from '@/features/task-plugins/api'
import { RequestPluginDryRunDialog } from '@/features/task-plugins/components/request-plugin-dry-run-dialog'
import { RequestPluginInstanceEditor } from '@/features/task-plugins/components/request-plugin-instance-editor'
import {
  REQUEST_PLUGIN_INSTANCES_QUERY_KEY,
  REQUEST_PLUGIN_OPTIONS_QUERY_KEY,
} from '@/features/task-plugins/lib/request-plugins'
import type { RequestPluginInstance } from '@/features/task-plugins/types'
import {
  getServerErrorMessage,
  requireServerSuccess,
} from '@/lib/server-error-message'

import { RequestRuleList } from './components/request-rule-list'

/** Every change saves the whole instance list at once. */
export function RequestProcessing() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<RequestPluginInstance | 'new' | null>(
    null
  )
  const [deleteTarget, setDeleteTarget] =
    useState<RequestPluginInstance | null>(null)
  const [dryRunOpen, setDryRunOpen] = useState(false)
  const instancesQuery = useQuery({
    queryKey: REQUEST_PLUGIN_INSTANCES_QUERY_KEY,
    queryFn: listRequestPluginInstances,
    meta: { errorToast: false },
  })
  const pluginsQuery = useQuery({
    queryKey: REQUEST_PLUGIN_OPTIONS_QUERY_KEY,
    queryFn: listRequestPluginOptions,
  })
  const groupsQuery = useQuery({
    queryKey: ['groups'],
    queryFn: async () => requireServerSuccess(await getGroups()),
  })
  const modelsQuery = useQuery({
    queryKey: ['enabled-models'],
    queryFn: async () => requireServerSuccess(await getEnabledModels()),
  })
  const onSaved = (instances: RequestPluginInstance[]) =>
    queryClient.setQueryData(REQUEST_PLUGIN_INSTANCES_QUERY_KEY, instances)
  const listMutation = useMutation({
    mutationFn: saveRequestPluginInstances,
    onSuccess: (instances) => {
      onSaved(instances)
      setDeleteTarget(null)
    },
  })
  const editorMutation = useMutation({
    mutationFn: saveRequestPluginInstances,
    meta: { errorToast: false },
    onSuccess: (instances) => {
      onSaved(instances)
      setEditing(null)
    },
  })
  const instances = instancesQuery.data ?? []
  const plugins = pluginsQuery.data ?? []
  const instanceCounts: Record<string, number> = {}
  for (const instance of instances) {
    instanceCounts[instance.plugin] = (instanceCounts[instance.plugin] ?? 0) + 1
  }
  const groups = groupsQuery.data?.data ?? []
  const models = modelsQuery.data?.data ?? []
  const busy = listMutation.isPending || editorMutation.isPending

  const move = (index: number, offset: -1 | 1) => {
    const next = [...instances]
    ;[next[index], next[index + offset]] = [next[index + offset], next[index]]
    listMutation.mutate(next)
  }
  const openEditor = (instance: RequestPluginInstance | 'new') => {
    editorMutation.reset()
    setEditing(instance)
  }

  let content = null
  if (instancesQuery.isPending) content = <LoadingState />
  else if (instancesQuery.isError) {
    content = (
      <ErrorState
        description={getServerErrorMessage(instancesQuery.error)}
        onRetry={() => void instancesQuery.refetch()}
      />
    )
  } else if (instances.length === 0) {
    content = (
      <EmptyState
        title={t('No request processing yet')}
        description={t(
          'Add an instance to check or change requests before they reach the model.'
        )}
      />
    )
  } else {
    content = (
      <RequestRuleList
        instances={instances}
        plugins={plugins}
        pluginsLoaded={pluginsQuery.isSuccess}
        busy={busy}
        onMove={move}
        onEnable={(index, enabled) =>
          listMutation.mutate(
            instances.map((item, itemIndex) =>
              itemIndex === index ? { ...item, enabled } : item
            )
          )
        }
        onEdit={openEditor}
        onDelete={setDeleteTarget}
      />
    )
  }

  return (
    <>
      <SectionPageLayout stackActionsOnMobile>
        <SectionPageLayout.Title>
          {t('Request processing')}
        </SectionPageLayout.Title>
        <SectionPageLayout.Actions>
          <NodeSyncIndicator topics={['options']} />
          <Button
            variant='outline'
            className='h-auto min-h-8 max-w-full py-1.5 wrap-anywhere whitespace-normal'
            disabled={!instancesQuery.isSuccess}
            onClick={() => setDryRunOpen(true)}
          >
            <Play aria-hidden='true' />
            {t('Dry run')}
          </Button>
          <Button
            className='h-auto min-h-8 max-w-full py-1.5 wrap-anywhere whitespace-normal'
            disabled={!instancesQuery.isSuccess || busy}
            onClick={() => openEditor('new')}
          >
            <Plus aria-hidden='true' />
            {t('Add')}
          </Button>
        </SectionPageLayout.Actions>
        <SectionPageLayout.Content>
          <div className='mx-auto w-full max-w-6xl min-w-0'>{content}</div>
        </SectionPageLayout.Content>
      </SectionPageLayout>
      <RequestPluginInstanceEditor
        open={editing !== null}
        instance={editing === 'new' ? null : editing}
        plugins={plugins}
        instanceCounts={instanceCounts}
        groups={groups}
        models={models}
        saving={editorMutation.isPending}
        error={
          editorMutation.isError
            ? getServerErrorMessage(editorMutation.error)
            : undefined
        }
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        onSave={(instance) => {
          const index =
            editing === 'new' || editing === null
              ? -1
              : instances.findIndex((item) => item.id === editing.id)
          editorMutation.mutate(
            index < 0
              ? [...instances, instance]
              : instances.map((item, itemIndex) =>
                  itemIndex === index ? instance : item
                )
          )
        }}
      />
      <RequestPluginDryRunDialog
        open={dryRunOpen}
        onOpenChange={setDryRunOpen}
        instances={instances}
        plugins={plugins}
        groups={groups}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !listMutation.isPending) setDeleteTarget(null)
        }}
        title={t('Delete instance?')}
        desc={t(
          '{{name}} stops processing requests, including on channels that added it.',
          { name: deleteTarget?.name }
        )}
        destructive
        isLoading={listMutation.isPending}
        confirmText={t('Delete')}
        handleConfirm={() => {
          if (!deleteTarget) return
          listMutation.mutate(
            instances.filter((instance) => instance.id !== deleteTarget.id)
          )
        }}
      />
    </>
  )
}
