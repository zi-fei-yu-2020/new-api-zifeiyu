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

You should have received a copy of the GNU Affero Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { navigationLinkClassName } from '../lib/navigation-styles'
import { findCurrentTopNavLink } from '../lib/url-utils'
import type { TopNavLink } from '../types'

type PublicNavigationProps = {
  links: TopNavLink[]
  pathname?: string
  orientation?: 'horizontal' | 'vertical'
  className?: string
  onNavigate?: (
    link: TopNavLink,
    event: React.MouseEvent<HTMLAnchorElement>
  ) => void
}

/**
 * Shared links for the public navigation drawer and both desktop headers.
 */
export function PublicNavigation({
  links,
  pathname,
  orientation = 'horizontal',
  className,
  onNavigate,
}: PublicNavigationProps) {
  const { t } = useTranslation()
  const vertical = orientation === 'vertical'
  const currentLink = findCurrentTopNavLink(links, pathname)
  return (
    <nav
      aria-label={t('Primary navigation')}
      className={cn(
        vertical
          ? 'flex min-w-0 flex-col gap-1'
          : 'hidden min-w-0 max-w-full items-center justify-center-safe gap-0.5 overflow-x-auto p-1 lg:flex',
        className
      )}
    >
      {links.map((link) => {
        const isActive = link === currentLink
        const linkClassName = cn(
          navigationLinkClassName,
          'relative inline-flex shrink-0 items-center',
          vertical
            ? 'min-h-11 max-w-full px-3 py-2 text-start text-base aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2.5 aria-[current=page]:before:start-0.5 aria-[current=page]:before:w-0.5 aria-[current=page]:before:rounded-full aria-[current=page]:before:bg-current'
            : 'min-h-9 px-2.5 text-sm whitespace-nowrap aria-[current=page]:text-foreground aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-2.5 aria-[current=page]:after:bottom-0.5 aria-[current=page]:after:h-0.5 aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-primary',
          link.disabled && 'pointer-events-none opacity-50'
        )

        const label = (
          <span className={vertical ? 'min-w-0 wrap-anywhere' : undefined}>
            {link.title}
          </span>
        )

        if (link.external) {
          return (
            <a
              key={`${link.title}:${link.href}`}
              href={link.href}
              target='_blank'
              rel='noopener noreferrer'
              aria-disabled={link.disabled}
              tabIndex={link.disabled ? -1 : undefined}
              onClick={(event) => onNavigate?.(link, event)}
              className={linkClassName}
            >
              {label}
            </a>
          )
        }

        return (
          <Link
            key={`${link.title}:${link.href}`}
            to={link.href}
            disabled={link.disabled}
            activeOptions={{ exact: true }}
            aria-current={isActive ? 'page' : undefined}
            onClick={(event) => onNavigate?.(link, event)}
            className={linkClassName}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
