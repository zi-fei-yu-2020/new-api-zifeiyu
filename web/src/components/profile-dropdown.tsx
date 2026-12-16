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
import {
  User,
  Wallet,
  LogOut,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
} from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { SignOutDialog } from '@/components/sign-out-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useThemeCustomization } from '@/context/theme-customization-provider'
import { useIsSidebarModuleVisible } from '@/hooks/use-sidebar-config'
import { useUserDisplay } from '@/hooks/use-user-display'
import { getUserAvatarFallback, getUserAvatarStyle } from '@/lib/avatar'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

const menuItemClassName =
  'min-h-11 cursor-pointer gap-2.5 px-2.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-[variant=destructive]:focus-visible:ring-destructive-foreground sm:min-h-9'

export function ProfileDropdown() {
  const { t } = useTranslation()
  const { mode, setMode } = useThemeCustomization()
  const isDark = mode === 'dark'
  const navigate = useNavigate()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const signOutRequested = useRef(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const identityId = useId()
  const user = useAuthStore((state) => state.auth.user)
  const { displayName, roleLabel } = useUserDisplay(user)
  const isSuperAdmin = user?.role === ROLE.SUPER_ADMIN
  const isWalletVisible = useIsSidebarModuleVisible('/wallet')
  const isSecurityVisible = useIsSidebarModuleVisible('/security')
  const avatarName = user?.username || displayName
  const avatarFallback = getUserAvatarFallback(avatarName)
  const avatarFallbackStyle = useMemo(
    () => getUserAvatarStyle(avatarName),
    [avatarName]
  )

  return (
    <>
      <DropdownMenu
        modal={false}
        onOpenChange={(open) => {
          if (open) signOutRequested.current = false
        }}
        onOpenChangeComplete={(open) => {
          if (open || !signOutRequested.current) return
          signOutRequested.current = false
          // Let the confirmation capture the avatar as its return-focus target.
          triggerRef.current?.focus({ preventScroll: true })
          setSignOutOpen(true)
        }}
      >
        <DropdownMenuTrigger
          aria-label={t('Account Actions')}
          render={
            <Button
              ref={triggerRef}
              variant='ghost'
              className='focus-visible:ring-ring data-popup-open:border-input size-11 rounded-full p-0 focus-visible:ring-2 sm:size-9'
            />
          }
        >
          <Avatar aria-hidden className='max-h-full max-w-full'>
            <AvatarFallback
              className='text-xs font-semibold'
              style={avatarFallbackStyle}
            >
              {avatarFallback}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align='end'
          sideOffset={8}
          aria-describedby={identityId}
          className='w-72 max-w-[min(var(--available-width,100vw),calc(100vw-1rem))] min-w-0 overscroll-contain rounded-xl p-1.5 shadow-md'
        >
          <div
            id={identityId}
            className='border-border flex items-start gap-2.5 border-b px-2.5 py-3'
          >
            <Avatar size='lg' aria-hidden>
              <AvatarFallback
                className='font-semibold'
                style={avatarFallbackStyle}
              >
                {avatarFallback}
              </AvatarFallback>
            </Avatar>
            <div className='min-w-0 flex-1'>
              <p
                dir='auto'
                title={displayName}
                className='text-foreground line-clamp-2 text-sm leading-snug font-semibold wrap-anywhere'
              >
                {displayName}
              </p>
              <dl className='text-muted-foreground mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs leading-4'>
                {roleLabel && (
                  <div className='min-w-0 wrap-anywhere'>
                    <dt className='sr-only'>{t('Role')}</dt>
                    <dd>{roleLabel}</dd>
                  </div>
                )}
                {user && user.id > 0 && (
                  <div className='flex min-w-0 flex-wrap items-baseline gap-x-1'>
                    <dt>{t('User ID')}</dt>
                    <dd className='tabular-nums'>{user.id}</dd>
                  </div>
                )}
                {user?.group && (
                  <div className='flex w-full min-w-0 items-baseline gap-1'>
                    <dt className='shrink-0'>{t('Group')}</dt>
                    <dd
                      dir='auto'
                      title={user.group}
                      className='min-w-0 truncate'
                    >
                      {user.group}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          <DropdownMenuGroup className='mt-1.5 space-y-0.5'>
            <DropdownMenuItem
              className={menuItemClassName}
              onClick={() => navigate({ to: '/profile' })}
            >
              <User aria-hidden />
              <span className='min-w-0 wrap-anywhere'>{t('Profile')}</span>
            </DropdownMenuItem>

            {isSecurityVisible && (
              <DropdownMenuItem
                className={menuItemClassName}
                onClick={() => navigate({ to: '/security' })}
              >
                <ShieldCheck aria-hidden />
                <span className='min-w-0 wrap-anywhere'>
                  {t('Security & Access')}
                </span>
              </DropdownMenuItem>
            )}

            {isWalletVisible && (
              <DropdownMenuItem
                className={menuItemClassName}
                onClick={() => navigate({ to: '/wallet' })}
              >
                <Wallet aria-hidden />
                <span className='min-w-0 wrap-anywhere'>{t('Wallet')}</span>
              </DropdownMenuItem>
            )}

            {isSuperAdmin && (
              <DropdownMenuItem
                className={menuItemClassName}
                onClick={() =>
                  navigate({
                    to: '/system-settings/site/$section',
                    params: { section: 'system-info' },
                  })
                }
              >
                <Settings aria-hidden />
                <span className='min-w-0 wrap-anywhere'>
                  {t('System Settings')}
                </span>
              </DropdownMenuItem>
            )}

            <DropdownMenuItem
              className={menuItemClassName}
              aria-label={t('Toggle theme')}
              aria-describedby={`${identityId}-theme-mode`}
              onClick={() => setMode(isDark ? 'light' : 'dark')}
            >
              {isDark ? <Sun aria-hidden /> : <Moon aria-hidden />}
              <span className='min-w-0 flex-1 wrap-anywhere'>
                {t('Toggle theme')}
              </span>
              <span
                id={`${identityId}-theme-mode`}
                className='text-muted-foreground shrink-0 text-xs'
              >
                {isDark ? t('Dark') : t('Light')}
              </span>
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator className='mx-1 my-1.5' />

          <DropdownMenuItem
            className={menuItemClassName}
            variant='destructive'
            onClick={() => {
              signOutRequested.current = true
            }}
          >
            <LogOut aria-hidden />
            <span className='min-w-0 wrap-anywhere'>{t('Sign out')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} />
    </>
  )
}
