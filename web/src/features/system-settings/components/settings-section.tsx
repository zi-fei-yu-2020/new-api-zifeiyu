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
import { cn } from '@/lib/utils'

import { useSuppressSettingsSectionHeader } from './settings-page-context'
import {
  SettingsSectionNavigation,
  type SettingsOutlineEntry,
} from './settings-section-navigation'

type SettingsSectionProps = {
  title: string
  titleProps?: React.HTMLAttributes<HTMLHeadingElement>
  children: React.ReactNode
  className?: string
  outline?: readonly SettingsOutlineEntry[]
}

export function SettingsSection({
  title,
  titleProps,
  children,
  className,
  outline,
}: SettingsSectionProps) {
  const suppressHeader = useSuppressSettingsSectionHeader()

  return (
    <section
      className={cn(
        '@container/settings bg-card text-card-foreground border-border flex min-w-0 flex-col gap-4 rounded-xl border p-4 sm:gap-5 sm:px-6 sm:py-5',
        className
      )}
    >
      {!suppressHeader && (
        <h3
          {...titleProps}
          className={cn(
            'text-lg leading-snug font-semibold tracking-tight wrap-anywhere',
            titleProps?.className
          )}
        >
          {title}
        </h3>
      )}
      {outline && outline.length > 1 ? (
        <>
          <SettingsSectionNavigation title={title} entries={outline} />
          <div className='[&_[tabindex="-1"]:focus:is(h3,h4,label,[role=heading])]:text-primary min-w-0 [&_:is(input,button,textarea,select,[tabindex])]:scroll-mt-[calc(var(--settings-outline-height,3rem)+1rem)]'>
            {children}
          </div>
        </>
      ) : (
        children
      )}
    </section>
  )
}
