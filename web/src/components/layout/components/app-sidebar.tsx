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
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useTranslation } from 'react-i18next'

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { useDirection } from '@/context/direction-provider'
import { useLayout } from '@/context/layout-provider'
import { useSidebarView } from '@/hooks/use-sidebar-view'
import { MOTION_TRANSITION, MOTION_VARIANTS } from '@/lib/motion'

import { NavGroup } from './nav-group'
import { SidebarViewHeader } from './sidebar-view-header'
import { SystemBrand } from './system-brand'

/**
 * Application sidebar.
 *
 * Adopts the Vercel / Cloudflare "drill-in" pattern: the URL drives
 * which sidebar *view* is rendered. Clicking a top-level entry like
 * `System Settings` swaps the sidebar to a contextual workspace —
 * with a `← Back to Dashboard` affordance — instead of stacking the
 * sub-navigation inside the root tree.
 *
 * Architecture:
 *   - View resolution + filtering: {@link useSidebarView}
 *   - View registry: `layout/lib/sidebar-view-registry.ts`
 *   - Per-view header: {@link SidebarViewHeader}
 *
 * Adding a new nested view only requires registering a {@link SidebarView}
 * in the registry; this component requires no changes.
 */
export function AppSidebar() {
  const { t } = useTranslation()
  const { collapsible, variant } = useLayout()
  const { key, view, navGroups } = useSidebarView()
  const shouldReduce = useReducedMotion()
  const { isMobile } = useSidebar()
  const { dir } = useDirection()

  return (
    <Sidebar
      collapsible={collapsible}
      variant={variant}
      dir={dir}
      side={dir === 'rtl' ? 'right' : 'left'}
      rail={collapsible !== 'none' && <SidebarRail />}
    >
      <SidebarHeader className='border-sidebar-border h-(--app-header-height) shrink-0 flex-row items-center justify-between border-b px-3.5 py-0 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0'>
        <SystemBrand variant='sidebar' />
        {isMobile && (
          <SidebarTrigger size='icon-lg' className='text-muted-foreground' />
        )}
      </SidebarHeader>
      {view && <SidebarViewHeader view={view} />}

      <SidebarContent
        role='navigation'
        aria-label={t('Sidebar')}
        className='group-data-[collapsible=icon]:no-scrollbar pt-2.5 pb-3 in-data-[mobile=true]:pb-[max(0.75rem,env(safe-area-inset-bottom))] in-data-[mobile=true]:[&_[data-sidebar=menu-button]]:min-h-10 in-data-[mobile=true]:[&_[data-sidebar=menu-sub-button]]:min-h-9'
      >
        <AnimatePresence mode='wait' initial={false}>
          <motion.div
            key={key}
            initial={
              shouldReduce ? false : MOTION_VARIANTS.sidebarSlide.initial
            }
            animate={MOTION_VARIANTS.sidebarSlide.animate}
            exit={shouldReduce ? undefined : MOTION_VARIANTS.sidebarSlide.exit}
            transition={MOTION_TRANSITION.fast}
            className='divide-sidebar-border flex flex-col gap-2.5 group-data-[collapsible=icon]:gap-2 group-data-[collapsible=icon]:divide-y'
          >
            {navGroups.map((props) => (
              <NavGroup
                key={props.id || props.title}
                {...props}
                collapsible={collapsible}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </SidebarContent>
    </Sidebar>
  )
}
