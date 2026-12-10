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
import { memo, useId } from 'react'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

type SettingsCardProps = {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
  headingId?: string
}

export const SettingsCard = memo(function SettingsCard({
  title,
  description,
  children,
  className,
  headingId,
}: SettingsCardProps) {
  const generatedId = useId()
  const titleId = headingId ?? generatedId

  return (
    <Card
      role='region'
      aria-labelledby={titleId}
      className={cn('gap-4 sm:py-5', className)}
    >
      <CardHeader className='sm:px-5'>
        <CardTitle
          id={titleId}
          role='heading'
          aria-level={3}
          tabIndex={headingId ? -1 : undefined}
          className='scroll-mt-4 text-lg font-semibold tracking-tight wrap-anywhere'
        >
          {title}
        </CardTitle>
        {description && (
          <CardDescription className='max-w-prose leading-relaxed'>
            {description}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className='sm:px-5'>{children}</CardContent>
    </Card>
  )
})
