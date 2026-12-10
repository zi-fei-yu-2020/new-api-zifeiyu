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
import { IconBadge } from '@/components/ui/icon-badge'
import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

export function ModelIcon(props: {
  name: string
  icon?: string
  size?: 'sm' | 'lg'
  className?: string
}) {
  const iconSize = props.size === 'sm' ? 16 : 22

  return (
    <IconBadge
      size={props.size ?? 'lg'}
      className={cn(
        'border-border/70 rounded-lg text-sm font-semibold',
        props.icon
          ? 'bg-card text-card-foreground'
          : 'bg-accent text-accent-foreground',
        props.className
      )}
    >
      {props.icon
        ? getLobeIcon(props.icon, iconSize)
        : props.name?.charAt(0).toUpperCase() || '?'}
    </IconBadge>
  )
}
