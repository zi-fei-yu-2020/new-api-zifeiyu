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
import { Link, useLocation } from '@tanstack/react-router'
import {
  ChevronRight,
  ExternalLink,
  Loader2,
  MessageSquare,
} from 'lucide-react'
import { useMemo, useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { fetchActiveChatKey } from '@/features/chat/hooks/use-active-chat-key'
import { useChatPresets } from '@/features/chat/hooks/use-chat-presets'
import {
  chatLinkRequiresApiKey,
  resolveChatUrl,
  type ChatPreset,
} from '@/features/chat/lib/chat-links'
import { handleServerError } from '@/lib/handle-server-error'
import { cn } from '@/lib/utils'

import { navigationMenuItemClassName } from '../lib/navigation-styles'
import { normalizeHref } from '../lib/url-utils'
import type { NavChatPresets } from '../types'

/**
 * Sub-menu item for a single chat preset
 */
function ChatMenuItem({
  preset,
  active,
  loading,
  onOpen,
  onNavigate,
  preload,
}: {
  preset: ChatPreset
  active: boolean
  loading: boolean
  onOpen: (preset: ChatPreset) => void | Promise<void>
  onNavigate: () => void
  preload?: false
}) {
  if (preset.type === 'web') {
    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton
          isActive={active}
          render={
            <Link
              to='/chat/$chatId'
              params={{ chatId: preset.id }}
              activeOptions={{ exact: true }}
              aria-current={active ? 'page' : undefined}
              preload={preload}
              onClick={onNavigate}
            />
          }
        >
          <span className='min-w-0 flex-1 truncate whitespace-nowrap'>
            {preset.name}
          </span>
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    )
  }

  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton
        render={<button type='button' />}
        onClick={() => {
          if (!loading) void onOpen(preset)
        }}
        aria-disabled={loading ? 'true' : undefined}
        isActive={false}
        className='w-full justify-between text-start'
      >
        <span className='min-w-0 flex-1 truncate whitespace-nowrap'>
          {preset.name}
        </span>
        {loading ? (
          <Loader2
            aria-hidden='true'
            className='size-4 shrink-0 animate-spin'
          />
        ) : (
          <ExternalLink aria-hidden='true' className='size-4 shrink-0' />
        )}
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  )
}

/**
 * Dropdown menu item for a single chat preset
 */
function DropdownPresetItem({
  preset,
  active,
  loading,
  onOpen,
}: {
  preset: ChatPreset
  active: boolean
  loading: boolean
  onOpen: (preset: ChatPreset) => void | Promise<void>
}) {
  if (preset.type === 'web') {
    return (
      <DropdownMenuItem
        className={cn('min-w-0 wrap-anywhere', navigationMenuItemClassName)}
        render={
          <Link
            to='/chat/$chatId'
            params={{ chatId: preset.id }}
            activeOptions={{ exact: true }}
            aria-current={active ? 'page' : undefined}
          />
        }
      >
        {preset.name}
      </DropdownMenuItem>
    )
  }

  return (
    <DropdownMenuItem
      disabled={loading}
      onClick={() => {
        if (!loading) void onOpen(preset)
      }}
    >
      <span className='min-w-0 wrap-anywhere'>{preset.name}</span>
      {loading ? (
        <Loader2
          aria-hidden='true'
          className='ms-auto size-4 animate-spin opacity-70'
        />
      ) : (
        <ExternalLink
          aria-hidden='true'
          className='ms-auto size-4 opacity-70'
        />
      )}
    </DropdownMenuItem>
  )
}

/**
 * Dynamic chat presets navigation item
 */
export function ChatPresetsItem({
  item,
  iconOnly,
}: {
  item: NavChatPresets
  iconOnly: boolean
}) {
  const { t } = useTranslation()
  const { chatPresets, serverAddress } = useChatPresets()
  const { isMobile, setOpenMobile } = useSidebar()
  const pathname = useLocation({
    select: (location) => normalizeHref(location.pathname),
  })
  const [loadingPresetId, setLoadingPresetId] = useState<string | null>(null)
  const loadingPresetIdRef = useRef<string | null>(null)

  const visiblePresets = useMemo(
    () => chatPresets.filter((preset) => preset.type !== 'fluent'),
    [chatPresets]
  )
  const currentPreset = visiblePresets.find(
    (preset) => preset.type === 'web' && pathname === `/chat/${preset.id}`
  )?.id
  const [disclosure, setDisclosure] = useState({
    currentPreset,
    open: currentPreset !== undefined,
  })
  const presetChanged = disclosure.currentPreset !== currentPreset
  const isOpen =
    disclosure.open || (presetChanged && currentPreset !== undefined)
  if (presetChanged) setDisclosure({ currentPreset, open: isOpen })

  const handleOpenExternal = useCallback(
    async (preset: ChatPreset) => {
      if (preset.type === 'web') return

      const needsKey = chatLinkRequiresApiKey(preset.url)
      let activeKey: string | undefined

      if (needsKey && loadingPresetIdRef.current) {
        toast.info(t('Preparing your chat link, please try again in a moment.'))
        return
      }

      if (needsKey) {
        loadingPresetIdRef.current = preset.id
        setLoadingPresetId(preset.id)
        try {
          activeKey = await fetchActiveChatKey()
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : t(
                  'Unable to prepare chat link. Please ensure you have an enabled API key.'
                )
          handleServerError(error, message)
          return
        } finally {
          loadingPresetIdRef.current = null
          setLoadingPresetId(null)
        }
      }

      const url = resolveChatUrl({
        template: preset.url,
        apiKey: needsKey ? activeKey : undefined,
        serverAddress,
      })

      if (!url) {
        toast.error(t('Invalid chat link. Please contact the administrator.'))
        return
      }

      if (typeof window === 'undefined') return

      window.open(url, '_blank', 'noopener')
      setOpenMobile(false)
    },
    [serverAddress, setOpenMobile, t]
  )

  // Don't render if no visible presets
  if (visiblePresets.length === 0) {
    return null
  }

  if (iconOnly) {
    const Icon = item.icon ?? MessageSquare
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                tooltip={item.title}
                isActive={currentPreset !== undefined}
                aria-current={currentPreset !== undefined ? 'true' : undefined}
              />
            }
          >
            <Icon aria-hidden='true' className='size-4 shrink-0' />
            <span className='sr-only'>{item.title}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side='inline-end'
            align='start'
            sideOffset={6}
            className='w-max max-w-[min(16rem,var(--available-width))]'
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>{item.title}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {visiblePresets.map((preset) => (
                <DropdownPresetItem
                  key={preset.id}
                  preset={preset}
                  active={currentPreset === preset.id}
                  loading={loadingPresetId === preset.id}
                  onOpen={handleOpenExternal}
                />
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    )
  }

  const containsHiddenCurrent = !isOpen && currentPreset !== undefined
  return (
    <Collapsible
      open={isOpen}
      onOpenChange={(open) => setDisclosure({ currentPreset, open })}
      render={<SidebarMenuItem />}
    >
      <CollapsibleTrigger
        className='group/collapsible-trigger'
        render={
          <SidebarMenuButton
            isActive={containsHiddenCurrent}
            aria-current={containsHiddenCurrent ? 'true' : undefined}
          />
        }
      >
        {item.icon && <item.icon aria-hidden='true' className='shrink-0' />}
        <span className='min-w-0 flex-1 truncate'>{item.title}</span>
        <ChevronRight
          aria-hidden='true'
          className='ms-auto size-4 shrink-0 transition-transform duration-200 group-aria-expanded/collapsible-trigger:rotate-90 motion-reduce:transition-none rtl:-scale-x-100'
        />
      </CollapsibleTrigger>
      <CollapsibleContent className='CollapsibleContent'>
        <SidebarMenuSub>
          {visiblePresets.map((preset) => (
            <ChatMenuItem
              key={preset.id}
              preset={preset}
              active={currentPreset === preset.id}
              loading={loadingPresetId === preset.id}
              onOpen={handleOpenExternal}
              onNavigate={() => setOpenMobile(false)}
              preload={isMobile ? false : undefined}
            />
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}
