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
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { Menu, X } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { sideDrawerContentClassName } from '@/components/drawer-layout'
import { LanguageSwitcher } from '@/components/language-switcher'
import { NotificationCenter } from '@/components/notification-center'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import { defaultTopNavLinks } from '../config/top-nav.config'
import type { TopNavLink } from '../types'
import { HeaderLogo } from './header-logo'
import { PublicNavigation } from './public-navigation'

const AUTH_PROMPT_SECONDS = 5

type AuthPromptTarget = {
  title: string
  href: string
}

export interface PublicHeaderProps {
  navLinks?: TopNavLink[]
  mobileLinks?: TopNavLink[]
  navContent?: React.ReactNode
  showLanguageSwitcher?: boolean
  logo?: React.ReactNode
  siteName?: string
  homeUrl?: string
  leftContent?: React.ReactNode
  rightContent?: React.ReactNode
  showNavigation?: boolean
  showAuthButtons?: boolean
  showNotifications?: boolean
  className?: string
}

export function PublicHeader(props: PublicHeaderProps) {
  const {
    navLinks = defaultTopNavLinks,
    showLanguageSwitcher = true,
    logo: customLogo,
    siteName: customSiteName,
    homeUrl = '/',
    showAuthButtons = true,
    showNotifications = true,
  } = props

  const { t } = useTranslation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [authPromptTarget, setAuthPromptTarget] =
    useState<AuthPromptTarget | null>(null)
  const [authPromptSecondsLeft, setAuthPromptSecondsLeft] =
    useState(AUTH_PROMPT_SECONDS)
  const { auth } = useAuthStore()
  const {
    systemName,
    logo: systemLogo,
    loading,
    logoLoaded,
  } = useSystemConfig()
  const dynamicLinks = useTopNavLinks()
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const user = auth.user
  const isAuthenticated = !!user
  const displaySiteName = customSiteName || systemName
  const links =
    dynamicLinks.length > 0
      ? dynamicLinks
      : navLinks.map((link) => ({ ...link, title: t(link.title) }))

  let logoContent: ReactNode = (
    <HeaderLogo
      src={systemLogo}
      loading={loading}
      logoLoaded={logoLoaded}
      className='dark:bg-brand-logo-surface size-full object-contain dark:rounded-md dark:p-1'
    />
  )
  if (customLogo) logoContent = customLogo
  if (loading) logoContent = <Skeleton className='size-full' />

  let authContent = (
    <Button
      size='lg'
      className='px-4 font-semibold'
      render={<Link to='/sign-in' />}
    >
      {t('Sign in')}
    </Button>
  )
  if (isAuthenticated) authContent = <ProfileDropdown />
  if (loading) authContent = <Skeleton className='h-8 w-20' />

  useEffect(() => {
    if (!mobileOpen) return

    const mediaQuery = window.matchMedia('(min-width: 1280px)')
    const closeForLargeScreen = () => {
      if (mediaQuery.matches) setMobileOpen(false)
    }

    closeForLargeScreen()
    mediaQuery.addEventListener('change', closeForLargeScreen)

    return () => {
      mediaQuery.removeEventListener('change', closeForLargeScreen)
    }
  }, [mobileOpen])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!authPromptTarget) return

    const intervalId = window.setInterval(() => {
      setAuthPromptSecondsLeft((seconds) => Math.max(seconds - 1, 0))
    }, 1000)

    const timeoutId = window.setTimeout(() => {
      const redirect = authPromptTarget.href
      setAuthPromptTarget(null)
      navigate({ to: '/sign-in', search: { redirect } })
    }, AUTH_PROMPT_SECONDS * 1000)

    return () => {
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [authPromptTarget, navigate])

  const closeAuthPrompt = useCallback(() => {
    setAuthPromptTarget(null)
    setAuthPromptSecondsLeft(AUTH_PROMPT_SECONDS)
  }, [])

  const navigateToSignIn = useCallback(() => {
    const redirect = authPromptTarget?.href || '/'
    setAuthPromptTarget(null)
    navigate({ to: '/sign-in', search: { redirect } })
  }, [authPromptTarget?.href, navigate])

  const handleNavLinkClick = useCallback(
    (
      event: React.MouseEvent<HTMLAnchorElement>,
      link: TopNavLink,
      closeMobile = false
    ) => {
      if (link.disabled) {
        event.preventDefault()
        return
      }

      if (link.requiresAuth) {
        event.preventDefault()
        if (closeMobile) {
          setMobileOpen(false)
        }
        setAuthPromptSecondsLeft(AUTH_PROMPT_SECONDS)
        setAuthPromptTarget({
          title: link.title,
          href: link.href,
        })
        return
      }

      if (closeMobile) {
        setMobileOpen(false)
      }
    },
    []
  )

  return (
    <>
      <header className='border-border bg-card text-card-foreground fixed inset-x-0 top-0 z-50 h-(--app-header-height) border-b'>
        <div className='mx-auto flex h-full max-w-7xl items-center px-3 sm:px-6 lg:px-8'>
          <div className='grid h-full w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:gap-3 xl:grid-cols-[auto_minmax(0,1fr)_auto]'>
            {/* Logo */}
            <div className='@container/system-brand flex min-w-0 shrink-0 items-center gap-1 xl:min-w-36'>
              <Link
                to={homeUrl}
                className='focus-visible:outline-ring flex min-h-10 min-w-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2'
              >
                <div className='flex size-7 shrink-0 items-center justify-center'>
                  {logoContent}
                </div>
                <span
                  className='max-w-48 truncate text-sm font-semibold tracking-tight'
                  title={displaySiteName}
                >
                  {loading ? (
                    <Skeleton className='h-4 w-16' />
                  ) : (
                    displaySiteName
                  )}
                </span>
              </Link>
            </div>

            {/* Desktop nav */}
            <PublicNavigation
              links={links}
              pathname={pathname}
              className='col-start-2 row-start-1 lg:hidden xl:flex'
              onNavigate={(link, event) => handleNavLinkClick(event, link)}
            />

            <div className='col-start-2 row-start-1 flex min-w-0 items-center justify-end gap-1 sm:gap-2 xl:col-start-3'>
              <div className='flex min-w-0 items-center gap-1 sm:gap-2'>
                {showLanguageSwitcher && (
                  <div className='hidden xl:block'>
                    <LanguageSwitcher />
                  </div>
                )}
                {showNotifications && <NotificationCenter />}
                {showAuthButtons && (
                  <div
                    className={cn(
                      'min-w-0',
                      (!isAuthenticated || loading) && 'hidden xl:block',
                      (showLanguageSwitcher || showNotifications) &&
                        'border-border xl:border-s xl:ps-2'
                    )}
                  >
                    {authContent}
                  </div>
                )}
              </div>
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  render={
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-lg'
                      className='size-11 sm:size-9 xl:hidden'
                      aria-label={t('Toggle navigation menu')}
                    />
                  }
                >
                  <Menu aria-hidden='true' className='size-5' />
                </SheetTrigger>
                <SheetContent
                  side='right'
                  showCloseButton={false}
                  className={sideDrawerContentClassName(
                    'w-[min(22rem,calc(100%-1rem))] bg-card motion-reduce:transition-none'
                  )}
                >
                  <SheetHeader className='shrink-0 flex-row items-center gap-1.5 px-3 py-2.5'>
                    <SheetTitle className='min-w-0 flex-1 text-base leading-tight wrap-anywhere'>
                      {t('Primary navigation')}
                    </SheetTitle>
                    {showLanguageSwitcher && <LanguageSwitcher />}
                    <SheetClose
                      render={
                        <Button
                          variant='ghost'
                          size='icon-lg'
                          className='size-11 sm:size-9'
                          aria-label={t('Close')}
                        />
                      }
                    >
                      <X aria-hidden='true' className='size-4' />
                    </SheetClose>
                  </SheetHeader>
                  <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2.5'>
                    <PublicNavigation
                      orientation='vertical'
                      links={links}
                      pathname={pathname}
                      onNavigate={(link, event) =>
                        handleNavLinkClick(event, link, true)
                      }
                    />
                  </div>
                  {showAuthButtons && (
                    <SheetFooter className='shrink-0 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]'>
                      <Button
                        size='lg'
                        className='h-auto min-h-11 w-full py-2 text-center font-semibold wrap-anywhere whitespace-normal'
                        render={
                          <Link
                            to={isAuthenticated ? '/dashboard' : '/sign-in'}
                          />
                        }
                        onClick={() => setMobileOpen(false)}
                      >
                        {isAuthenticated ? t('Go to Dashboard') : t('Sign in')}
                      </Button>
                    </SheetFooter>
                  )}
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      <Dialog
        open={!!authPromptTarget}
        onOpenChange={(open) => {
          if (!open) {
            closeAuthPrompt()
          }
        }}
        title={t('Sign in required')}
        description={t('Please sign in to view {{module}}.', {
          module: authPromptTarget?.title || '',
        })}
        contentClassName='sm:max-w-md'
        contentHeight='auto'
        footer={
          <>
            <Button variant='outline' onClick={closeAuthPrompt}>
              {t('Cancel')}
            </Button>
            <Button onClick={navigateToSignIn}>{t('Sign in now')}</Button>
          </>
        }
      >
        <div className='bg-muted/40 text-muted-foreground rounded-lg px-3 py-2 text-sm'>
          {t('Redirecting to sign in in {{seconds}} seconds.', {
            seconds: authPromptSecondsLeft,
          })}
        </div>
      </Dialog>
    </>
  )
}
