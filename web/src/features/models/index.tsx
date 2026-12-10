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
import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Boxes, Building2, Plus, Server } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useMediaQuery } from '@/hooks'
import { requireServerSuccess } from '@/lib/server-error-message'
import { cn } from '@/lib/utils'

import { listDeployments } from './api'
import { DeploymentAccessGuard } from './components/deployment-access-guard'
import { DeploymentsTable } from './components/deployments-table'
import { CreateDeploymentDrawer } from './components/dialogs/create-deployment-drawer'
import { ModelsDialogs } from './components/models-dialogs'
import { ModelsPrimaryButtons } from './components/models-primary-buttons'
import { ModelsProvider, useModels } from './components/models-provider'
import { ModelsTable } from './components/models-table'
import { VendorsTable } from './components/vendors-table'
import { useModelDeploymentSettings } from './hooks/use-model-deployment-settings'
import { deploymentsQueryKeys } from './lib'
import {
  type ModelsSectionId,
  MODELS_DEFAULT_SECTION,
  MODELS_SECTION_IDS,
} from './section-registry'

const route = getRouteApi('/_authenticated/models/$section')

const SECTION_META: Record<
  ModelsSectionId,
  { titleKey: string; tabKey: string; icon: typeof Boxes }
> = {
  metadata: {
    titleKey: 'Model management',
    tabKey: 'Models',
    icon: Boxes,
  },
  vendors: {
    titleKey: 'Vendor management',
    tabKey: 'Vendors',
    icon: Building2,
  },
  deployments: {
    titleKey: 'Deployments',
    tabKey: 'Deployments',
    icon: Server,
  },
}

function ModelsContent() {
  const { t } = useTranslation()
  const isMobile = useMediaQuery('(max-width: 640px)')
  const navigate = useNavigate({ from: '/models/$section' })
  const { tabCategory, setTabCategory, setOpen, setCurrentVendor } = useModels()
  const params = route.useParams()
  const activeSection = (params.section ??
    MODELS_DEFAULT_SECTION) as ModelsSectionId

  // Deployment create dialog state
  const [createDeploymentOpen, setCreateDeploymentOpen] = useState(false)

  // keep context state in sync (for components that rely on it)
  useEffect(() => {
    if (tabCategory !== activeSection) {
      setTabCategory(activeSection)
    }
  }, [activeSection, setTabCategory, tabCategory])

  const handleSectionChange = useCallback(
    (section: string) => {
      void navigate({
        to: '/models/$section',
        params: { section: section as ModelsSectionId },
        search: (previous) => previous,
      })
    },
    [navigate]
  )

  const meta = SECTION_META[activeSection] ?? SECTION_META.metadata

  let actions = <ModelsPrimaryButtons compact={isMobile} />
  let content = <ModelsTable />
  if (activeSection === 'vendors') {
    actions = (
      <Button
        size='sm'
        onClick={() => {
          setCurrentVendor(null)
          setOpen('create-vendor')
        }}
      >
        <Plus className='size-4' />
        {t('Add Vendor')}
      </Button>
    )
    content = <VendorsTable />
  } else if (activeSection === 'deployments') {
    actions = (
      <Button onClick={() => setCreateDeploymentOpen(true)} size='sm'>
        <Plus className='size-4' />
        {t('Create deployment')}
      </Button>
    )
    content = <DeploymentsSection />
  }

  return (
    <>
      <SectionPageLayout
        fixedContent={!isMobile}
        stackActionsOnMobile={activeSection === 'metadata'}
      >
        <SectionPageLayout.Title>{t(meta.titleKey)}</SectionPageLayout.Title>
        <SectionPageLayout.Actions>{actions}</SectionPageLayout.Actions>
        <SectionPageLayout.Content>
          <div
            className={cn(
              'flex min-h-0 min-w-0 flex-col gap-2.5 sm:gap-4',
              !isMobile && 'h-full'
            )}
          >
            <Tabs
              value={activeSection}
              onValueChange={handleSectionChange}
              className='shrink-0'
            >
              <TabsList
                aria-label={t('Model management')}
                className='bg-card grid grid-cols-3 items-stretch gap-1 sm:w-fit'
              >
                {MODELS_SECTION_IDS.map((section) => {
                  const Icon = SECTION_META[section].icon
                  return (
                    <TabsTrigger
                      key={section}
                      value={section}
                      className='data-active:border-primary/20 data-active:bg-secondary data-active:text-secondary-foreground data-active:hover:bg-secondary data-active:hover:text-secondary-foreground min-w-0 gap-1.5 px-1.5 text-xs wrap-anywhere whitespace-normal data-active:shadow-none sm:px-4 sm:text-sm'
                    >
                      <Icon aria-hidden='true' className='size-3.5' />
                      <span className='min-w-0'>
                        {t(SECTION_META[section].tabKey)}
                      </span>
                    </TabsTrigger>
                  )
                })}
              </TabsList>
            </Tabs>
            <div className={cn('min-h-0 min-w-0', !isMobile && 'flex-1')}>
              {content}
            </div>
          </div>
        </SectionPageLayout.Content>
      </SectionPageLayout>

      <ModelsDialogs />
      <CreateDeploymentDrawer
        open={createDeploymentOpen}
        onOpenChange={setCreateDeploymentOpen}
      />
    </>
  )
}

function DeploymentsSection() {
  const queryClient = useQueryClient()
  const {
    loading: deploymentLoading,
    loadingPhase,
    isIoNetEnabled,
    connectionLoading,
    connectionOk,
    connectionError,
    testConnection,
  } = useModelDeploymentSettings()

  // Prefetch deployments list while connection check is in progress.
  useEffect(() => {
    if (isIoNetEnabled && loadingPhase === 'connection') {
      const defaultParams = { p: 1, page_size: 10 }
      queryClient.prefetchQuery({
        queryKey: deploymentsQueryKeys.list(defaultParams),
        queryFn: async () =>
          requireServerSuccess(await listDeployments(defaultParams)),
        staleTime: 30 * 1000,
      })
    }
  }, [isIoNetEnabled, loadingPhase, queryClient])

  return (
    <DeploymentAccessGuard
      loading={deploymentLoading}
      loadingPhase={loadingPhase}
      isEnabled={isIoNetEnabled}
      connectionLoading={connectionLoading}
      connectionOk={connectionOk}
      connectionError={connectionError}
      onRetry={testConnection}
    >
      <DeploymentsTable />
    </DeploymentAccessGuard>
  )
}

export function Models() {
  return (
    <ModelsProvider>
      <ModelsContent />
    </ModelsProvider>
  )
}
