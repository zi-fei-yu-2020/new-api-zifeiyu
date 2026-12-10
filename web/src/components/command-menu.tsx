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
import { useNavigate } from '@tanstack/react-router'
import { defaultFilter, useCommandState } from 'cmdk'
import { ArrowUpRight, CornerDownLeft, FileText } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { resolveSidebarView } from '@/components/layout/lib/sidebar-view-registry'
import type { NavGroup, NavItem, NavLink } from '@/components/layout/types'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { DialogClose } from '@/components/ui/dialog'
import { Kbd, KbdGroup } from '@/components/ui/kbd'
import { useSearch } from '@/context/search-provider'
import { useSidebarConfig } from '@/hooks/use-sidebar-config'
import { useSidebarData } from '@/hooks/use-sidebar-data'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

type Destination = { item: NavLink; parent?: NavItem; keywords: string[] }

const RECENT_PAGE_LIMIT = 4
const PAGE_PATH = /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\/?$/i

function readRecentPages(storageKey: string | undefined): string[] {
  if (!storageKey) return []
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(storageKey) ?? 'null'
    )
    if (!Array.isArray(stored)) return []
    const paths = stored.filter(
      (value): value is string =>
        typeof value === 'string' && PAGE_PATH.test(value)
    )
    return [...new Set(paths)]
  } catch {
    return []
  }
}

function scoreDestination(
  value: string,
  search: string,
  keywords: string[] = []
): number {
  const query = search.trim().toLowerCase()
  const [title, ...categories] = keywords.map((keyword) =>
    keyword.toLowerCase()
  )
  if (title === query) return 1
  if (title?.includes(query)) return 0.9
  if (categories.some((category) => category.includes(query))) return 0.8
  const terms = query.split(/\s+/)
  if (
    terms.every(
      (term) =>
        title?.includes(term) ||
        categories.some((category) => category.includes(term))
    )
  ) {
    return 0.7
  }
  return defaultFilter(value, search, keywords) * 0.5
}

function CommandDestination(
  props: Destination & {
    onOpen: (url: NavLink['url']) => void
  }
) {
  const { item, parent, keywords, onOpen } = props
  const Icon = item.icon ?? parent?.icon ?? FileText

  return (
    <CommandItem
      value={`${item.title} ${item.url}`}
      keywords={[item.title, ...keywords, ...(parent ? [parent.title] : [])]}
      onSelect={() => onOpen(item.url)}
      className='group/destination data-selected:text-card-foreground data-selected:aria-selected:bg-sidebar-accent data-selected:aria-selected:text-sidebar-accent-foreground data-selected:not-aria-selected:hover:bg-muted min-h-11 cursor-pointer gap-2.5 rounded-md px-2.5 py-1.5 aria-selected:before:absolute aria-selected:before:inset-y-2 aria-selected:before:start-0.5 aria-selected:before:w-0.5 aria-selected:before:rounded-full aria-selected:before:bg-current data-selected:bg-transparent [&>svg:last-child]:hidden'
    >
      <span
        className='text-muted-foreground group-aria-selected/destination:text-sidebar-accent-foreground grid size-7 shrink-0 place-items-center'
        aria-hidden='true'
      >
        <Icon className='size-4' />
      </span>
      <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <span className='leading-snug wrap-anywhere'>{item.title}</span>
        {parent && (
          <span className='text-muted-foreground group-aria-selected/destination:text-sidebar-accent-foreground text-xs leading-snug wrap-anywhere'>
            {parent.title}
          </span>
        )}
      </span>
      <ArrowUpRight
        className='text-muted-foreground group-aria-selected/destination:text-sidebar-accent-foreground size-3.5 opacity-0 group-aria-selected/destination:opacity-100 rtl:-scale-x-100'
        aria-hidden='true'
      />
    </CommandItem>
  )
}

function CommandResults(props: {
  groups: NavGroup[]
  role: number
  accountId: number | undefined
  onOpen: (url: NavLink['url']) => void
}) {
  const { t } = useTranslation()
  const showRecent = useCommandState((state) => !state.search.trim())
  const storageKey =
    props.accountId === undefined
      ? undefined
      : `newapi:command-menu:recent:v1:${props.accountId}`
  const [recentPaths, setRecentPaths] = useState(() =>
    readRecentPages(storageKey)
  )
  const headings = { chat: t('Tools'), general: t('Console') }
  const groups = props.groups.map((group) => {
    const heading =
      group.id === 'chat' || group.id === 'general'
        ? headings[group.id]
        : group.title
    const keywords = [group.title, heading]
    if (group.id === 'system-administration') {
      keywords.push(t('System Settings'))
    }
    const destinations = group.items.flatMap<Destination>((item) => {
      if (props.role < (item.requiredRole ?? ROLE.USER)) return []
      if (item.url) return [{ item, keywords }]
      return (item.items ?? [])
        .filter((child) => props.role >= (child.requiredRole ?? ROLE.USER))
        .map((child) => ({ item: child, parent: item, keywords }))
    })
    return { id: group.id ?? group.title, heading, destinations }
  })

  // Only paths declared by the visible navigation qualify for history.
  // Route parameters, search text, and dynamic chat presets never enter it.
  const allowedPages = new Map<string, Destination>()
  for (const group of groups) {
    for (const destination of group.destinations) {
      const { url } = destination.item
      if (url && PAGE_PATH.test(url)) {
        allowedPages.set(url, destination)
      }
    }
  }
  const recent = showRecent
    ? recentPaths
        .flatMap((path) => {
          const destination = allowedPages.get(path)
          return destination ? [destination] : []
        })
        .slice(0, RECENT_PAGE_LIMIT)
    : []
  const shownInRecent = new Set(recent.map(({ item }) => item.url))
  const displayedGroups =
    recent.length === 0
      ? groups
      : [
          { id: 'recent', heading: t('Recent pages'), destinations: recent },
          ...groups.map((group) => ({
            ...group,
            destinations: group.destinations.filter(
              ({ item }) => !shownInRecent.has(item.url)
            ),
          })),
        ]

  const openDestination = (url: NavLink['url']) => {
    if (storageKey && url && allowedPages.has(url)) {
      const history = readRecentPages(storageKey).filter(
        (path) => path !== url && allowedPages.has(path)
      )
      const next = [url, ...history].slice(0, RECENT_PAGE_LIMIT)
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
        setRecentPaths(next)
      } catch {
        // Local recents are optional when storage is unavailable.
      }
    }
    props.onOpen(url)
  }

  return (
    <CommandList className='mt-1.5 max-h-none min-h-0 flex-1 overscroll-contain px-1 pb-1'>
      <CommandEmpty className='text-muted-foreground py-10'>
        {t('No results found.')}
      </CommandEmpty>
      {displayedGroups.map(
        ({ id, heading, destinations }) =>
          destinations.length > 0 && (
            <CommandGroup
              key={id}
              heading={heading}
              className='border-border px-0 py-1.5 [&+&]:border-t **:[[cmdk-group-heading]]:px-2.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:tracking-normal **:[[cmdk-group-heading]]:normal-case'
            >
              {destinations.map((destination) => (
                <CommandDestination
                  key={destination.item.url}
                  {...destination}
                  onOpen={openDestination}
                />
              ))}
            </CommandGroup>
          )
      )}
    </CommandList>
  )
}

export function CommandMenu() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { open, setOpen } = useSearch()
  const inputRef = useRef<HTMLInputElement>(null)
  const [session, setSession] = useState({ open, version: 0 })
  if (session.open !== open) {
    // Keep the exiting content until the next opening, even if the portal
    // hasn't unmounted yet. A new cmdk instance resets both search and selection.
    setSession({ open, version: session.version + Number(open) })
  }
  useLayoutEffect(() => {
    // During a quick reopen, Dialog can keep focus inside the old popup.
    if (open) inputRef.current?.focus({ preventScroll: true })
  }, [open])

  const { navGroups } = useSidebarData()
  const visibleGroups = useSidebarConfig(navGroups)
  const role = useAuthStore((state) => state.auth.user?.role ?? ROLE.GUEST)
  const accountId = useAuthStore((state) => state.auth.user?.id)

  // Use the console's existing status and sidebar settings without loading
  // badge data or resolving chat preset credentials for the launcher.
  const rootGroups = visibleGroups.filter(
    (group) => role >= ROLE.USER && (group.id !== 'admin' || role >= ROLE.ADMIN)
  )
  const settingsUrl = '/system-settings/site'
  const settingsVisible =
    role === ROLE.SUPER_ADMIN &&
    rootGroups.some((group) =>
      group.items.some((item) => item.url === settingsUrl)
    )
  const settingsView = settingsVisible ? resolveSidebarView(settingsUrl) : null
  const groups = [...rootGroups, ...(settingsView?.getNavGroups(t, {}) ?? [])]

  const openDestination = (url: NavLink['url']) => {
    setOpen(false)
    void navigate({ to: url })
  }

  return (
    <Dialog
      modal
      open={open}
      onOpenChange={setOpen}
      title={t('Search')}
      showCloseButton={false}
      contentHeight='min(28rem, 62dvh)'
      contentClassName='bg-card gap-0 overflow-hidden px-1 py-0 sm:max-w-xl sm:px-1 sm:py-0'
      headerClassName='px-3 pt-3.5 pb-2 sm:px-4'
      titleClassName='text-lg leading-snug font-semibold tracking-tight'
      bodyClassName='h-full px-0 py-0'
      footerClassName='bg-muted/45 border-border -mx-1 mb-0 flex-row items-center justify-end gap-2 border-t px-4 py-2 sm:-mx-1 sm:mb-0 sm:justify-between sm:px-5 sm:py-2'
      footer={
        <>
          <KbdGroup
            className='hidden sm:inline-flex pointer-coarse:hidden'
            aria-hidden='true'
          >
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            <Kbd>
              <CornerDownLeft className='size-3' />
            </Kbd>
          </KbdGroup>
          <DialogClose
            render={
              <Button
                type='button'
                variant='outline'
                className='ms-auto min-h-11 gap-2 sm:min-h-8'
              />
            }
          >
            {t('Close')}
            <Kbd
              className='hidden sm:inline-flex pointer-coarse:hidden'
              aria-hidden='true'
            >
              Esc
            </Kbd>
          </DialogClose>
        </>
      }
    >
      <Command
        key={`${accountId}:${session.version}`}
        label={t('Search')}
        filter={scoreDestination}
        vimBindings={false}
        className='bg-card [&_[data-slot=input-group]]:bg-background [&_[data-slot=input-group]]:focus-within:border-ring [&_[data-slot=input-group]]:focus-within:ring-ring/55 min-h-0 px-3 pt-0 pb-1 sm:px-4 [&_[data-slot=command-input-wrapper]]:shrink-0 [&_[data-slot=command-input-wrapper]]:px-1 [&_[data-slot=input-group]]:min-h-11 [&_[data-slot=input-group]]:rounded-lg [&_[data-slot=input-group]]:px-3 [&_[data-slot=input-group]]:focus-within:ring-2'
      >
        <CommandInput
          ref={inputRef}
          className='min-h-11 text-base sm:text-sm'
          placeholder={t('Type a command or search...')}
        />
        <CommandResults
          groups={groups}
          role={role}
          accountId={accountId}
          onOpen={openDestination}
        />
      </Command>
    </Dialog>
  )
}
