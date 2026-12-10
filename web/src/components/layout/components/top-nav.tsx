/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronDown, Compass } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

import { navigationMenuItemClassName } from '../lib/navigation-styles'
import { findCurrentTopNavLink } from '../lib/url-utils'
import type { TopNavLink } from '../types'
import { PublicNavigation } from './public-navigation'

type TopNavProps = {
  links: TopNavLink[]
  className?: string
}

/**
 * Console wrapper around the shared public navigation.
 */
export function TopNav({ links, className }: TopNavProps) {
  const { t } = useTranslation()
  const pathname = useLocation({ select: (location) => location.pathname })
  const currentLink = findCurrentTopNavLink(links, pathname)
  const availableSpace = useRef<HTMLDivElement>(null)
  const linkRow = useRef<HTMLDivElement>(null)
  const menuTrigger = useRef<HTMLButtonElement>(null)
  const menuContent = useRef<HTMLDivElement>(null)
  const restoreNavigationFocus = useRef(false)
  const [showInline, setShowInline] = useState(false)

  useEffect(() => {
    const available = availableSpace.current
    const row = linkRow.current
    if (!available || !row) return

    // Keep the row measurable in dropdown mode so label and font changes
    // can bring it back without waiting for the window to resize.
    const observer = new ResizeObserver(() => {
      const fits =
        row.getBoundingClientRect().width <=
        available.getBoundingClientRect().width
      const focused = row.ownerDocument.activeElement
      restoreNavigationFocus.current =
        focused !== null &&
        (fits
          ? focused === menuTrigger.current ||
            (menuContent.current?.contains(focused) ?? false)
          : row.contains(focused))
      setShowInline(fits)
    })
    observer.observe(available)
    observer.observe(row)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!restoreNavigationFocus.current) return
    restoreNavigationFocus.current = false

    // Keep keyboard focus in navigation when the focused control disappears.
    const target = showInline
      ? (linkRow.current?.querySelector<HTMLAnchorElement>(
          'a[href][aria-current="page"]:not([aria-disabled="true"])'
        ) ??
        linkRow.current?.querySelector<HTMLAnchorElement>(
          'a[href]:not([aria-disabled="true"])'
        ))
      : menuTrigger.current
    target?.focus({ preventScroll: true })
  }, [showInline])

  return (
    <div
      ref={availableSpace}
      className='relative grid w-full min-w-0 place-items-center'
    >
      <div
        className={cn(
          'max-w-full overflow-clip',
          !showInline && 'invisible absolute inset-0'
        )}
        aria-hidden={!showInline}
        inert={!showInline}
      >
        <div ref={linkRow} className='w-max'>
          <PublicNavigation
            links={links}
            pathname={pathname}
            className={cn('flex overflow-visible', className)}
          />
        </div>
      </div>
      {!showInline && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                ref={menuTrigger}
                variant='ghost'
                size='icon-lg'
                className='max-w-full gap-1.5 px-0 max-[384px]:size-[2rem] sm:w-auto sm:px-2.5'
                aria-label={t('Toggle navigation menu')}
              />
            }
          >
            <Compass aria-hidden='true' className='size-4 shrink-0' />
            {currentLink && (
              <span className='hidden truncate sm:block'>
                {currentLink.title}
              </span>
            )}
            <ChevronDown
              aria-hidden='true'
              className='hidden size-3 shrink-0 sm:block'
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            ref={menuContent}
            align='center'
            className='w-max max-w-[min(24rem,var(--available-width))] overscroll-contain p-1.5'
          >
            {links.map((link) => (
              <DropdownMenuItem
                key={`${link.title}:${link.href}`}
                disabled={link.disabled}
                className={cn(
                  'min-h-10 min-w-0 px-2.5 wrap-anywhere sm:min-h-9',
                  navigationMenuItemClassName
                )}
                render={
                  link.external ? (
                    <a
                      href={link.href}
                      target='_blank'
                      rel='noopener noreferrer'
                    />
                  ) : (
                    <Link
                      to={link.href}
                      activeOptions={{ exact: true }}
                      aria-current={link === currentLink ? 'page' : undefined}
                    />
                  )
                }
              >
                {link.title}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
