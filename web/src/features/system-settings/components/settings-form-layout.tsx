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
import type { ComponentProps, ReactNode } from 'react'

import { FormItem } from '@/components/ui/form'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

type SettingsFormGridProps = {
  children: ReactNode
  className?: string
}

type SettingsFormGridItemProps = SettingsFormGridProps & {
  span?: 'default' | 'full'
}

type SettingsSwitchItemProps = ComponentProps<typeof FormItem>
type SettingsSwitchRowProps = ComponentProps<'div'>
type SettingsControlGroupProps = ComponentProps<'div'>
type SettingsControlChildrenProps = ComponentProps<'div'>
type SettingsSwitchFieldProps = SettingsSwitchRowProps & {
  controlId?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label: ReactNode
  description?: ReactNode
  disabled?: boolean
  /** Extra classes for the switch, e.g. a warning color while it is on. */
  switchClassName?: string
}

const settingsSwitchRowClassName =
  'flex min-w-0 flex-row items-center justify-between gap-3 py-2.5 sm:gap-4'

export function SettingsFormGrid(props: SettingsFormGridProps) {
  return (
    <div
      data-settings-form-span='full'
      className={cn(
        'grid min-w-0 grid-cols-1 items-start gap-x-6 gap-y-5 @2xl/settings:grid-cols-2',
        '[&>[data-settings-form-span=full]]:col-span-full',
        '[&>*]:min-w-0',
        '[&>[data-slot=form-item]:has(textarea)]:col-span-full',
        '[&>[data-slot=form-item]:has([data-slot=switch])]:col-span-full',
        props.className
      )}
    >
      {props.children}
    </div>
  )
}

export function SettingsFormGridItem(props: SettingsFormGridItemProps) {
  return (
    <div
      data-settings-form-span={props.span === 'full' ? 'full' : undefined}
      className={cn(
        'min-w-0',
        props.span === 'full' && 'col-span-full',
        props.className
      )}
    >
      {props.children}
    </div>
  )
}

export function SettingsFormGroup(
  props: SettingsFormGridProps & {
    headingId: string
    title: string
  }
) {
  return (
    <section
      aria-labelledby={props.headingId}
      className={cn('flex min-w-0 flex-col gap-3 sm:gap-4', props.className)}
    >
      <h3
        id={props.headingId}
        tabIndex={-1}
        className='scroll-mt-4 text-base font-semibold tracking-tight wrap-anywhere'
      >
        {props.title}
      </h3>
      {props.children}
    </section>
  )
}

export function SettingsSwitchItem({
  className,
  ...props
}: SettingsSwitchItemProps) {
  return (
    <FormItem
      data-settings-form-span='full'
      className={cn(settingsSwitchRowClassName, className)}
      {...props}
    />
  )
}

export function SettingsSwitchRow({
  className,
  ...props
}: SettingsSwitchRowProps) {
  return (
    <div
      data-settings-form-span='full'
      className={cn(settingsSwitchRowClassName, className)}
      {...props}
    />
  )
}

export function SettingsSwitchField({
  controlId,
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  className,
  switchClassName,
  ...props
}: SettingsSwitchFieldProps) {
  return (
    <SettingsSwitchRow className={className} {...props}>
      <SettingsSwitchContent>
        <Label htmlFor={controlId} className='text-sm font-medium'>
          {label}
        </Label>
        {description ? (
          <p
            id={controlId ? `${controlId}-description` : undefined}
            className='text-muted-foreground text-xs'
          >
            {description}
          </p>
        ) : null}
      </SettingsSwitchContent>
      <Switch
        id={controlId}
        aria-describedby={
          controlId && description ? `${controlId}-description` : undefined
        }
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={switchClassName}
      />
    </SettingsSwitchRow>
  )
}

export function SettingsSwitchContent(props: SettingsFormGridProps) {
  return (
    <div className={cn('min-w-0 space-y-0.5 wrap-anywhere', props.className)}>
      {props.children}
    </div>
  )
}

export function SettingsControlGroup({
  className,
  ...props
}: SettingsControlGroupProps) {
  return (
    <div
      data-settings-form-span='full'
      className={cn(
        'border-border bg-muted/25 min-w-0 space-y-3 rounded-lg border px-3 py-2.5 sm:px-4',
        className
      )}
      {...props}
    />
  )
}

export function SettingsControlChildren({
  className,
  ...props
}: SettingsControlChildrenProps) {
  return (
    <div
      className={cn(
        'border-border ms-1 min-w-0 border-s ps-3 sm:ms-2',
        className
      )}
      {...props}
    />
  )
}

export function SettingsForm({ className, ...props }: ComponentProps<'form'>) {
  return (
    <form
      className={cn(
        'grid min-w-0 grid-cols-1 items-start gap-x-6 gap-y-5 @2xl/settings:grid-cols-2',
        '[&>*:not([data-slot=form-item])]:col-span-full',
        '[&>[data-settings-form-span=full]]:col-span-full',
        '[&>[data-slot=alert]]:col-span-full',
        '[&>*]:min-w-0',
        '[&>[data-slot=form-item]:has(textarea)]:col-span-full',
        '[&>[data-slot=form-item]:has([data-slot=switch])]:col-span-full',
        className
      )}
      {...props}
    />
  )
}
