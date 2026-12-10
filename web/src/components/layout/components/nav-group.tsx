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
import { ChevronRight, Dot, List } from 'lucide-react'
import { type ReactNode, useState } from 'react'

import { Badge } from '@/components/ui/badge'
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
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import type { Collapsible as SidebarCollapseMode } from '@/context/layout-provider'
import { cn } from '@/lib/utils'

import { navigationMenuItemClassName } from '../lib/navigation-styles'
import { checkIsActive, normalizeHref } from '../lib/url-utils'
import type {
  NavCollapsible,
  NavChatPresets,
  NavItem,
  NavLink,
  NavGroup as NavGroupProps,
} from '../types'
import { ChatPresetsItem } from './chat-presets-item'

function useSidebarDisclosure(currentPath: string | null, defaultOpen = false) {
  const [disclosure, setDisclosure] = useState({
    currentPath,
    open: defaultOpen || currentPath !== null,
  })

  // Reveal the location after navigation, while allowing a manual close here.
  const routeChanged = disclosure.currentPath !== currentPath
  const open = disclosure.open || (routeChanged && currentPath !== null)
  if (routeChanged) setDisclosure({ currentPath, open })

  return [
    open,
    (open: boolean) => setDisclosure({ currentPath, open }),
  ] as const
}

function isSidebarItemCurrent(href: string, item: NavItem) {
  return (
    checkIsActive(href, item) ||
    (item.items?.some((subItem) => checkIsActive(href, subItem)) ?? false)
  )
}

/**
 * Sidebar navigation group component
 * Renders a group of navigation items, supporting regular links and collapsible submenus
 */
export function NavGroup({
  title,
  items,
  collapsible = 'icon',
}: NavGroupProps & { collapsible?: SidebarCollapseMode }) {
  const { state, isMobile } = useSidebar()
  const href = useLocation({
    select: (location) => location.href.split('#')[0],
  })
  const iconOnly = collapsible === 'icon' && state === 'collapsed' && !isMobile
  const pathname = normalizeHref(href)
  const containsCurrentPage = items.some((item) =>
    item.type === 'chat-presets'
      ? pathname.startsWith('/chat/')
      : isSidebarItemCurrent(href, item)
  )
  const [groupOpen, setGroupOpen] = useSidebarDisclosure(
    containsCurrentPage ? pathname : null,
    true
  )
  const groupTitle = title.trim()
  const canCollapse = Boolean(groupTitle) && !iconOnly
  const showItems = !canCollapse || groupOpen

  if (items.length === 0) return null

  return (
    <Collapsible
      open={showItems}
      onOpenChange={setGroupOpen}
      render={<SidebarGroup />}
      className='gap-1 px-2.5 py-0 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:not-first:pt-2'
    >
      {canCollapse && (
        <SidebarGroupLabel
          render={<CollapsibleTrigger />}
          aria-current={containsCurrentPage && !showItems ? 'true' : undefined}
          className={cn(
            'group/group-label text-muted-foreground relative h-auto min-h-7 w-full justify-between gap-2 rounded-md px-2 py-1 text-start text-xs leading-snug tracking-normal normal-case focus-visible:ring-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring focus-visible:outline-solid in-data-[mobile=true]:min-h-10 not-aria-[current=true]:hover:bg-sidebar-foreground/7 not-aria-[current=true]:hover:text-sidebar-foreground',
            'aria-[current=true]:bg-sidebar-accent aria-[current=true]:text-sidebar-accent-foreground aria-[current=true]:before:absolute aria-[current=true]:before:inset-y-2 aria-[current=true]:before:start-0.5 aria-[current=true]:before:w-0.5 aria-[current=true]:before:rounded-full aria-[current=true]:before:bg-current'
          )}
        >
          <span className='min-w-0 wrap-anywhere'>{title}</span>
          <ChevronRight
            aria-hidden='true'
            className='transition-transform group-aria-expanded/group-label:rotate-90 motion-reduce:transition-none rtl:-scale-x-100'
          />
        </SidebarGroupLabel>
      )}
      <CollapsibleContent keepMounted inert={!showItems}>
        <SidebarMenu
          className='gap-0.5 group-data-[collapsible=icon]:items-center'
          aria-label={groupTitle || undefined}
        >
          {items.map((item) => {
            const key = `${item.title}-${item.url || item.type}`

            if (item.type === 'chat-presets') {
              return (
                <ChatPresetsItem
                  key={key}
                  item={item as NavChatPresets}
                  iconOnly={iconOnly}
                />
              )
            }

            if (!item.items) {
              return (
                <SidebarMenuLink key={key} item={item as NavLink} href={href} />
              )
            }

            return (
              <SidebarMenuCollapsible
                key={key}
                item={item as NavCollapsible}
                href={href}
                iconOnly={iconOnly}
              />
            )
          })}
        </SidebarMenu>
      </CollapsibleContent>
    </Collapsible>
  )
}

/**
 * Navigation badge component
 */
function NavBadge({ children }: { children: ReactNode }) {
  return (
    <Badge
      variant='secondary'
      className='px-1 py-0 text-xs group-data-[collapsible=icon]:sr-only'
    >
      {children}
    </Badge>
  )
}

/**
 * Sidebar menu link item
 */
function SidebarMenuLink({ item, href }: { item: NavLink; href: string }) {
  const { isMobile, setOpenMobile } = useSidebar()
  const isActive = checkIsActive(href, item)
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        tooltip={item.title}
        render={
          <Link
            to={item.url}
            activeOptions={{ exact: true }}
            aria-current={isActive ? 'page' : undefined}
            preload={isMobile ? false : undefined}
            onClick={() => setOpenMobile(false)}
          />
        }
      >
        {item.icon ? (
          <item.icon aria-hidden='true' className='shrink-0' />
        ) : (
          <Dot
            aria-hidden='true'
            className='hidden group-data-[collapsible=icon]:block'
          />
        )}
        <span className='min-w-0 flex-1 truncate group-data-[collapsible=icon]:sr-only'>
          {item.title}
        </span>
        {item.badge && <NavBadge>{item.badge}</NavBadge>}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

/**
 * Sidebar collapsible menu item
 */
function SidebarMenuCollapsible({
  item,
  href,
  iconOnly,
}: {
  item: NavCollapsible
  href: string
  iconOnly: boolean
}) {
  const { isMobile, setOpenMobile } = useSidebar()
  const containsCurrentPage = isSidebarItemCurrent(href, item)
  const [isOpen, setIsOpen] = useSidebarDisclosure(
    containsCurrentPage ? normalizeHref(href) : null
  )

  if (iconOnly) {
    return (
      <SidebarMenuCollapsedDropdown
        item={item}
        href={href}
        containsCurrentPage={containsCurrentPage}
      />
    )
  }

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className='group/collapsible'
      render={<SidebarMenuItem />}
    >
      <CollapsibleTrigger
        className='group/collapsible-trigger'
        render={
          <SidebarMenuButton
            tooltip={item.title}
            isActive={containsCurrentPage && !isOpen}
            aria-current={containsCurrentPage && !isOpen ? 'true' : undefined}
          />
        }
      >
        {item.icon && <item.icon aria-hidden='true' className='shrink-0' />}
        <span className='min-w-0 flex-1 truncate'>{item.title}</span>
        {item.badge && <NavBadge>{item.badge}</NavBadge>}
        <ChevronRight
          aria-hidden='true'
          className='ms-auto size-4 shrink-0 transition-transform duration-200 group-aria-expanded/collapsible-trigger:rotate-90 motion-reduce:transition-none rtl:-scale-x-100'
        />
      </CollapsibleTrigger>
      <CollapsibleContent className='CollapsibleContent'>
        <SidebarMenuSub>
          {item.items.map((subItem) => {
            const isActive = checkIsActive(href, subItem)
            return (
              <SidebarMenuSubItem key={subItem.title}>
                <SidebarMenuSubButton
                  isActive={isActive}
                  render={
                    <Link
                      to={subItem.url}
                      activeOptions={{ exact: true }}
                      aria-current={isActive ? 'page' : undefined}
                      preload={isMobile ? false : undefined}
                      onClick={() => setOpenMobile(false)}
                    />
                  }
                >
                  {subItem.icon && (
                    <subItem.icon aria-hidden='true' className='shrink-0' />
                  )}
                  <span className='min-w-0 flex-1 truncate'>
                    {subItem.title}
                  </span>
                  {subItem.badge && <NavBadge>{subItem.badge}</NavBadge>}
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            )
          })}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

/**
 * Sidebar dropdown menu item when collapsed
 */
function SidebarMenuCollapsedDropdown({
  item,
  href,
  containsCurrentPage,
}: {
  item: NavCollapsible
  href: string
  containsCurrentPage: boolean
}) {
  const Icon = item.icon ?? List

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton
              tooltip={item.title}
              isActive={containsCurrentPage}
              aria-current={containsCurrentPage ? 'true' : undefined}
            />
          }
        >
          <Icon aria-hidden='true' className='shrink-0' />
          <span className='sr-only'>{item.title}</span>
          {item.badge && <NavBadge>{item.badge}</NavBadge>}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side='inline-end'
          align='start'
          sideOffset={6}
          className='w-max max-w-[min(16rem,var(--available-width))]'
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              {item.title} {item.badge ? `(${item.badge})` : ''}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {item.items.map((sub) => {
              const isActive = checkIsActive(href, sub)
              return (
                <DropdownMenuItem
                  key={`${sub.title}-${sub.url}`}
                  className={navigationMenuItemClassName}
                  render={
                    <Link
                      to={sub.url}
                      activeOptions={{ exact: true }}
                      aria-current={isActive ? 'page' : undefined}
                    />
                  }
                >
                  {sub.icon && <sub.icon aria-hidden='true' />}
                  <span className='min-w-0 wrap-anywhere'>{sub.title}</span>
                  {sub.badge && (
                    <span className='ms-auto text-xs'>{sub.badge}</span>
                  )}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}
