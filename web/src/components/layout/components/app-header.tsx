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
import { Link, useMatch } from '@tanstack/react-router'
import { Gamepad2, House } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '@/components/language-switcher'
import { NotificationCenter } from '@/components/notification-center'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Button } from '@/components/ui/button'
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import { useLayout } from '@/context/layout-provider'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'

import { defaultTopNavLinks } from '../config/top-nav.config'
import type { TopNavLink } from '../types'
import { Header } from './header'
import { TopNav } from './top-nav'

/**
 * General application Header component
 * Integrates navigation bar, search, configuration and profile functions
 *
 * @example
 * // Basic usage
 * <AppHeader />
 *
 * @example
 * // Custom navigation links
 * <AppHeader navLinks={customLinks} />
 *
 * @example
 * // Hide navigation bar and search box
 * <AppHeader showTopNav={false} showSearch={false} />
 *
 * @example
 * // Fully customize left and right content
 * <AppHeader
 *   leftContent={<CustomLeft />}
 *   rightContent={<CustomRight />}
 * />
 */
type AppHeaderProps = {
  /**
   * Custom navigation links, uses default global navigation or dynamically generated from backend if not provided
   */
  navLinks?: TopNavLink[]
  /**
   * Whether to show top navigation bar
   * @default true
   */
  showTopNav?: boolean
  /**
   * Left content, overrides TopNav if provided
   */
  leftContent?: React.ReactNode
  /**
   * Whether to show search box
   * @default true
   */
  showSearch?: boolean
  /**
   * Custom right content, overrides default right content if provided
   */
  rightContent?: React.ReactNode
  /**
   * Whether to show notification button
   * @default true
   */
  showNotifications?: boolean
  /**
   * Whether to show profile dropdown
   * @default true
   */
  showProfileDropdown?: boolean
}

export function AppHeader({
  navLinks = defaultTopNavLinks,
  showTopNav = true,
  leftContent,
  showSearch = true,
  rightContent,
  showNotifications = true,
  showProfileDropdown = true,
}: AppHeaderProps) {
  const { t } = useTranslation()
  // Prioritize dynamically generated links from backend
  const dynamicLinks = useTopNavLinks()
  const links =
    dynamicLinks.length > 0
      ? dynamicLinks
      : navLinks.map((link) => ({ ...link, title: t(link.title) }))

  const isOverview = useMatch({
    from: '/_authenticated/dashboard/$section',
    shouldThrow: false,
    select: (match) => match.params.section === 'overview',
  })
  const { collapsible } = useLayout()
  const { isMobile, mobileTriggerRef } = useSidebar()

  const left = (
    <div className='flex min-w-0 items-center gap-0.5 sm:gap-2'>
      {(isMobile || collapsible !== 'none') && (
        <SidebarTrigger
          ref={isMobile ? mobileTriggerRef : undefined}
          size='icon-lg'
          className='text-muted-foreground focus-visible:text-foreground max-[384px]:size-[2rem]'
          aria-label={isMobile ? t('Open navigation menu') : undefined}
          aria-haspopup={isMobile ? 'dialog' : undefined}
        />
      )}
      {isMobile ? (
        <Button
          type='button'
          variant='ghost'
          size='icon-lg'
          className='max-[384px]:size-[2rem]'
          render={<Link to='/' aria-label={t('Go to home')} />}
        >
          <House className='size-4' aria-hidden='true' />
        </Button>
      ) : (
        leftContent
      )}
    </div>
  )

  const center = showTopNav ? <TopNav links={links} /> : null

  const right = rightContent ?? (
    <div className='flex items-center justify-end gap-0.5 sm:gap-1.5 max-[384px]:[&>button]:size-[2rem]'>
      {links.some((link) => link.href === '/games') && (
        <Button
          type='button'
          variant='ghost'
          size='icon-lg'
          className='max-[384px]:size-[2rem] lg:hidden'
          render={<Link to='/games' aria-label={t('Game Center')} />}
        >
          <Gamepad2 className='size-4' />
        </Button>
      )}
      {showSearch && <Search className='@max-[44rem]/toolbar:max-w-9' />}
      {showNotifications && <NotificationCenter autoOpenNotice={isOverview} />}
      <LanguageSwitcher />
      {showProfileDropdown && <ProfileDropdown />}
    </div>
  )

  return (
    <Header
      className='@container/toolbar'
      contentClassName='max-w-none sm:gap-x-2 sm:px-4 lg:px-5 xl:px-6'
    >
      <Header.Left>{left}</Header.Left>
      <Header.Center>{center}</Header.Center>
      <Header.Right>{right}</Header.Right>
    </Header>
  )
}
