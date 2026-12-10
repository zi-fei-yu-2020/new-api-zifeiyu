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
import { LayoutDashboard } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { IconBadge } from '@/components/ui/icon-badge'
import { SettingsSwitchField } from '@/features/system-settings/components/settings-form-layout'
import { parseSidebarModulesAdmin } from '@/features/system-settings/maintenance/config'
import { useStatus } from '@/hooks/use-status'
import { api } from '@/lib/api'
import { handleServerError } from '@/lib/handle-server-error'
import { useAuthStore } from '@/stores/auth-store'

type SidebarModuleConfig = {
  enabled: boolean
  [key: string]: boolean
}

type SidebarModulesConfig = Record<string, SidebarModuleConfig>

type SectionDef = {
  key: string
  title: string
  description: string
  modules: { key: string; title: string; description: string }[]
}

export function SidebarModulesCard() {
  const { t } = useTranslation()
  const controlsId = useId()
  const { status } = useStatus()
  const [loading, setLoading] = useState(false)
  const [config, setConfig] = useState<SidebarModulesConfig>({})
  const currentUser = useAuthStore((s) => s.auth.user)
  const setUser = useAuthStore((s) => s.auth.setUser)

  const sectionDefs: SectionDef[] = [
    {
      key: 'chat',
      title: t('Chat Area'),
      description: t('Playground and chat functions'),
      modules: [
        {
          key: 'playground',
          title: t('Playground'),
          description: t('AI model testing environment'),
        },
        {
          key: 'image_studio',
          title: t('Image Studio'),
          description: t('Show Image Studio in the sidebar.'),
        },
        {
          key: 'translation_studio',
          title: t('Translation Studio'),
          description: t('Show Translation Studio in the sidebar.'),
        },
        {
          key: 'career_studio',
          title: t('Career Studio'),
          description: t('Show Career Studio in the sidebar.'),
        },
        {
          key: 'games',
          title: t('Game Center'),
          description: t('Show Game Center in the sidebar.'),
        },
        {
          key: 'chat',
          title: t('Chat'),
          description: t('Chat session management'),
        },
      ],
    },
    {
      key: 'console',
      title: t('Console Area'),
      description: t('Data management and log viewing'),
      modules: [
        {
          key: 'detail',
          title: t('Dashboard'),
          description: t('System data statistics'),
        },
        {
          key: 'token',
          title: t('Token Management'),
          description: t('API token management'),
        },
        {
          key: 'log',
          title: t('Usage Logs'),
          description: t('API usage records'),
        },
        {
          key: 'audit',
          title: t('Audit Logs'),
          description: t('Login, security and access records'),
        },
        {
          key: 'midjourney',
          title: t('Drawing Logs'),
          description: t('Drawing task records'),
        },
        {
          key: 'task',
          title: t('Task Logs'),
          description: t('System task records'),
        },
      ],
    },
    {
      key: 'personal',
      title: t('Personal Center Area'),
      description: t('User personal functions'),
      modules: [
        {
          key: 'topup',
          title: t('Wallet Management'),
          description: t('Balance and top-up management'),
        },
        {
          key: 'personal',
          title: t('Personal Settings'),
          description: t('Personal info settings'),
        },
        {
          key: 'security',
          title: t('Security & Access'),
          description: t('Manage your security settings and account access'),
        },
      ],
    },
  ]

  const adminConfig = parseSidebarModulesAdmin(
    status?.SidebarModulesAdmin as string | null | undefined
  )
  const visibleSectionDefs = status
    ? sectionDefs.flatMap((section) => {
        const adminSection = adminConfig[section.key]
        if (!adminSection?.enabled) return []

        const modules = section.modules.filter(
          (module) => adminSection[module.key] === true
        )
        return modules.length ? [{ ...section, modules }] : []
      })
    : []

  const loadConfig = useCallback(async () => {
    try {
      const res = await api.get('/api/user/self')
      if (res.data.success && res.data.data?.sidebar_modules) {
        const raw = res.data.data.sidebar_modules
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
        setConfig(parsed)
      } else {
        setConfig({})
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const toggleSection = (sectionKey: string, val: boolean) => {
    setConfig((prev) => ({
      ...prev,
      [sectionKey]: { ...prev[sectionKey], enabled: val },
    }))
  }

  const toggleModule = (
    sectionKey: string,
    moduleKey: string,
    val: boolean
  ) => {
    setConfig((prev) => ({
      ...prev,
      [sectionKey]: { ...prev[sectionKey], [moduleKey]: val },
    }))
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      const serialized = JSON.stringify(config)
      const res = await api.put('/api/user/self', {
        sidebar_modules: serialized,
      })
      if (res.data.success) {
        // Sync to auth-store so useSidebarConfig re-runs and the sidebar
        // updates immediately without needing a page refresh.
        if (currentUser) {
          setUser({ ...currentUser, sidebar_modules: serialized })
        }
        toast.success(t('Saved successfully'))
      } else {
        handleServerError(res.data, t('Save failed'))
      }
    } catch (error) {
      handleServerError(error, t('Save failed, please retry'))
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    const defaults: SidebarModulesConfig = {}
    for (const sec of visibleSectionDefs) {
      defaults[sec.key] = { enabled: true }
      for (const mod of sec.modules) defaults[sec.key][mod.key] = true
    }
    setConfig(defaults)
    toast.success(t('Reset to default configuration'))
  }

  if (!status) return null

  return (
    <Card
      data-card-hover='false'
      className='@container/sidebar-preferences gap-0 py-0'
    >
      <CardHeader className='border-b p-3 !pb-3 sm:p-5 sm:!pb-5'>
        <div className='flex items-center gap-3'>
          <IconBadge tone='info' size='title'>
            <LayoutDashboard />
          </IconBadge>
          <div className='min-w-0'>
            <CardTitle className='text-lg tracking-tight sm:text-xl'>
              <h2>{t('Sidebar Personal Settings')}</h2>
            </CardTitle>
            <CardDescription className='text-xs sm:text-sm'>
              {t('Customize sidebar display content')}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className='grid gap-4 p-3 sm:gap-5 sm:p-5'>
        {visibleSectionDefs.map((section) => {
          const sectionEnabled = config[section.key]?.enabled !== false
          return (
            <div key={section.key} className='grid min-w-0 gap-1'>
              <SettingsSwitchField
                controlId={`${controlsId}-${section.key}`}
                label={section.title}
                description={section.description}
                className='border-border border-b px-2'
                checked={sectionEnabled}
                onCheckedChange={(v) => toggleSection(section.key, v)}
              />
              <div className='grid min-w-0 gap-x-5 px-2 @xl/sidebar-preferences:grid-cols-2'>
                {section.modules.map((mod) => (
                  <SettingsSwitchField
                    key={mod.key}
                    controlId={`${controlsId}-${section.key}-${mod.key}`}
                    label={mod.title}
                    description={mod.description}
                    className='border-border border-b'
                    checked={config[section.key]?.[mod.key] !== false}
                    onCheckedChange={(v) =>
                      toggleModule(section.key, mod.key, v)
                    }
                    disabled={!sectionEnabled}
                  />
                ))}
              </div>
            </div>
          )
        })}

        <div className='border-border flex flex-col gap-2 border-t pt-4 sm:flex-row sm:flex-wrap sm:justify-end'>
          <Button
            variant='outline'
            onClick={handleReset}
            className='h-auto min-h-11 max-w-full px-3 py-2 wrap-anywhere whitespace-normal'
          >
            {t('Reset to Default')}
          </Button>
          <Button
            onClick={handleSave}
            disabled={loading}
            className='h-auto min-h-11 max-w-full px-3 py-2 wrap-anywhere whitespace-normal'
          >
            {loading ? t('Saving...') : t('Save Changes')}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
