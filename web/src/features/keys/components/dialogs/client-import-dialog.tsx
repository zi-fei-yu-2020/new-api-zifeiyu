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
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { Combobox } from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useChatPresets } from '@/features/chat/hooks/use-chat-presets'
import { getUserModels } from '@/lib/api'
import { requireServerSuccess } from '@/lib/server-error-message'

import {
  buildCCSwitchURL,
  buildMagpieURL,
  getImportBaseURL,
  isMagpieEndpointAllowed,
  type CCSwitchApp,
} from '../../lib/client-import'
import type { ApiKey, ApiKeyClient } from '../../types'

const APP_CONFIGS = {
  claude: {
    label: 'Claude',
    defaultName: 'My Claude',
    modelFields: [
      { key: 'model', labelKey: 'Primary Model', required: true },
      { key: 'haikuModel', labelKey: 'Haiku Model', required: false },
      { key: 'sonnetModel', labelKey: 'Sonnet Model', required: false },
      { key: 'opusModel', labelKey: 'Opus Model', required: false },
    ],
  },
  codex: {
    label: 'Codex',
    defaultName: 'My Codex',
    modelFields: [{ key: 'model', labelKey: 'Primary Model', required: true }],
  },
  gemini: {
    label: 'Gemini',
    defaultName: 'My Gemini',
    modelFields: [{ key: 'model', labelKey: 'Primary Model', required: true }],
  },
} as const

interface Props {
  token: Pick<ApiKey, 'id' | 'name'>
  initialClient: ApiKeyClient
  resolvedKey?: string
  loadingKey: boolean
  resolveKey: (id: number) => Promise<string | null>
  onClose: () => void
}

export function ClientImportDialog(props: Props) {
  const { t } = useTranslation()
  const [client, setClient] = useState(props.initialClient)
  const [app, setApp] = useState<CCSwitchApp>('claude')
  const [name, setName] = useState<string>(APP_CONFIGS.claude.defaultName)
  const [magpieName, setMagpieName] = useState(
    props.token.name.trim() || 'New API'
  )
  const [models, setModels] = useState<Record<string, string>>({})
  const [needsClick, setNeedsClick] = useState(false)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])

  const { serverAddress } = useChatPresets()
  const base = getImportBaseURL(serverAddress)
  const invalidMagpieAddress =
    client === 'magpie' && base !== null && !isMagpieEndpointAllowed(base)
  const { data: modelsData } = useQuery({
    queryKey: ['user-models-ccswitch'],
    queryFn: async () => requireServerSuccess(await getUserModels()),
    enabled: client === 'cc-switch',
    staleTime: 5 * 60 * 1000,
  })
  const modelOptions = useMemo(
    () =>
      (modelsData?.data ?? []).map((model) => ({ value: model, label: model })),
    [modelsData]
  )
  const currentConfig = APP_CONFIGS[app]
  const openLabel = client === 'magpie' ? t('Open Magpie') : t('Open CC Switch')
  const handleAppChange = (value: string) => {
    if (value !== 'claude' && value !== 'codex' && value !== 'gemini') return
    setApp(value)
    setName(APP_CONFIGS[value].defaultName)
    setModels({})
  }
  const close = () => {
    pending.current?.abort()
    props.onClose()
  }
  const handleSubmit = async () => {
    if (pending.current || !base || invalidMagpieAddress) return
    if (client === 'cc-switch' && !models.model) {
      toast.warning(t('Please select a primary model'))
      return
    }
    const request = new AbortController()
    pending.current = request
    try {
      const key = props.resolvedKey || (await props.resolveKey(props.token.id))
      if (!key || request.signal.aborted) return
      // A slow key lookup can outlive a browser's permission to open a native app.
      // The next click uses the key already resolved in page memory.
      if (!props.resolvedKey && navigator.userActivation?.isActive === false) {
        setNeedsClick(true)
        return
      }
      const url =
        client === 'magpie'
          ? buildMagpieURL(base, magpieName.trim(), props.token.id, key)
          : buildCCSwitchURL(
              base,
              app,
              name.trim() || currentConfig.defaultName,
              models,
              key
            )
      window.open(url, '_self', 'noopener,noreferrer')
      close()
    } catch {
      toast.error(t('Could not open the selected client.'))
    } finally {
      pending.current = null
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
      title={t('Import API key')}
      description={`${props.token.name} · #${props.token.id}`}
      contentClassName='sm:max-w-md'
      contentHeight='auto'
      bodyClassName='space-y-4'
      footer={
        <>
          <Button variant='outline' onClick={close}>
            {t('Cancel')}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              props.loadingKey ||
              !base ||
              invalidMagpieAddress ||
              (client === 'magpie' && !magpieName.trim())
            }
          >
            {props.loadingKey ? t('Loading...') : openLabel}
          </Button>
        </>
      }
    >
      <Tabs
        value={client}
        onValueChange={(value) => {
          if (value === 'cc-switch' || value === 'magpie') {
            setClient(value)
            setNeedsClick(false)
          }
        }}
      >
        <TabsList aria-label={t('Client')}>
          <TabsTrigger value='cc-switch' disabled={props.loadingKey}>
            CC Switch
          </TabsTrigger>
          <TabsTrigger value='magpie' disabled={props.loadingKey}>
            Magpie
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value='cc-switch'
          hidden={client !== 'cc-switch'}
          className='space-y-4 pt-2'
        >
          <div className='space-y-2'>
            <Label>{t('Application')}</Label>
            <RadioGroup
              aria-label={t('Application')}
              disabled={props.loadingKey}
              value={app}
              onValueChange={handleAppChange}
              className='flex flex-wrap gap-x-4 gap-y-2'
            >
              {(
                Object.entries(APP_CONFIGS) as [
                  CCSwitchApp,
                  (typeof APP_CONFIGS)[CCSwitchApp],
                ][]
              ).map(([key, cfg]) => (
                <div key={key} className='flex items-center gap-2'>
                  <RadioGroupItem value={key} id={`app-${key}`} />
                  <Label htmlFor={`app-${key}`} className='cursor-pointer'>
                    {cfg.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
          <div className='space-y-2'>
            <Label htmlFor='cc-switch-name'>{t('Name')}</Label>
            <Input
              id='cc-switch-name'
              disabled={props.loadingKey}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={currentConfig.defaultName}
              className='font-sans'
            />
          </div>
          {currentConfig.modelFields.map((field) => (
            <div key={field.key} className='space-y-2'>
              <Label
                htmlFor={`cc-switch-${field.key}`}
                required={field.required}
              >
                {t(field.labelKey)}
              </Label>
              <Combobox
                id={`cc-switch-${field.key}`}
                aria-label={t(field.labelKey)}
                options={modelOptions}
                disabled={props.loadingKey}
                value={models[field.key] || ''}
                onValueChange={(v) =>
                  setModels((prev) => ({ ...prev, [field.key]: v ?? '' }))
                }
                placeholder={t('Select or enter model name')}
                emptyText={t('No models found')}
              />
            </div>
          ))}
        </TabsContent>
        <TabsContent
          value='magpie'
          hidden={client !== 'magpie'}
          className='space-y-4 pt-2'
        >
          <div className='space-y-2'>
            <Label htmlFor='magpie-name' required>
              {t('Name')}
            </Label>
            <Input
              id='magpie-name'
              disabled={props.loadingKey}
              aria-label={t('Name')}
              value={magpieName}
              onChange={(event) => setMagpieName(event.target.value)}
              maxLength={80}
              required
            />
          </div>
          {base && (
            <div className='space-y-1.5'>
              <span className='text-sm font-medium'>{t('API Base URL')}</span>
              <p className='text-muted-foreground font-mono text-xs break-all'>
                {base.href.replace(/\/$/, '')}
              </p>
            </div>
          )}
          <p className='text-muted-foreground text-sm'>
            {t('Magpie discovers the models available to this key.')}
          </p>
          <a
            href='https://usemagpie.ai/download'
            target='_blank'
            rel='noopener noreferrer'
            className='text-primary inline-flex rounded-sm text-sm underline underline-offset-4 focus-visible:outline-2'
          >
            {t('Download Magpie')}
          </a>
        </TabsContent>
      </Tabs>
      {(!base || invalidMagpieAddress) && (
        <p role='alert' className='text-destructive text-sm'>
          {invalidMagpieAddress
            ? t('Magpie requires HTTPS for public API addresses.')
            : t('Invalid API base URL')}
        </p>
      )}
      {needsClick && (
        <p role='status' className='text-muted-foreground text-sm'>
          {t('Your key is ready. Click Open again to continue.')}
        </p>
      )}
    </Dialog>
  )
}
