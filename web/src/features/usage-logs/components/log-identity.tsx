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
import { StatusBadge, type StatusVariant } from '@/components/status-badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { getUserAvatarFallback, getUserAvatarStyle } from '@/lib/avatar'
import { cn } from '@/lib/utils'

const channelColors: readonly StatusVariant[] = [
  'blue',
  'green',
  'purple',
  'amber',
  'cyan',
  'pink',
  'orange',
  'red',
]

export function LogChannelBadge(props: {
  channelId: number
  copyable?: boolean
}) {
  const channelId = String(props.channelId)

  return (
    <StatusBadge
      label={`#${channelId}`}
      variant={channelColors[props.channelId % channelColors.length]}
      copyText={channelId}
      copyable={props.copyable}
      showDot
      type='text'
      className='h-5 font-mono font-semibold [&>span[aria-hidden=true]]:size-2'
    />
  )
}

export function LogUserBadge(props: {
  username: string
  masked?: boolean
  className?: string
}) {
  return (
    <StatusBadge
      label={props.masked ? '••••' : props.username}
      autoColor={props.masked ? undefined : props.username}
      copyable={false}
      showDot={!props.masked}
      size='lg'
      type='text'
      className={cn('text-foreground font-semibold', props.className)}
    />
  )
}

export function LogUserAvatar(props: {
  username: string
  masked?: boolean
  className?: string
}) {
  return (
    <Avatar
      aria-hidden
      className={cn('ring-border/60 size-6 ring-1', props.className)}
    >
      <AvatarFallback
        className='text-[11px] font-semibold'
        style={props.masked ? undefined : getUserAvatarStyle(props.username)}
      >
        {props.masked ? '•' : getUserAvatarFallback(props.username)}
      </AvatarFallback>
    </Avatar>
  )
}
