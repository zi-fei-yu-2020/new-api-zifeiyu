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

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { SearchIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useSearch } from '@/context/search-provider'
import { cn } from '@/lib/utils'

import { Button } from './ui/button'
import { Kbd } from './ui/kbd'

type SearchProps = {
  className?: string
  type?: React.HTMLInputTypeAttribute
  placeholder?: string
}

function getPreferredSearchModifier() {
  if (typeof navigator === 'undefined') return 'Ctrl'
  if (/Mac|iPhone|iPad/i.test(navigator.userAgent)) return '⌘'
  return 'Ctrl'
}

export function Search({ className = '', placeholder }: SearchProps) {
  const { t } = useTranslation()
  const { open, setOpen } = useSearch()
  const resolvedPlaceholder = placeholder ?? t('Search')

  return (
    <Button
      type='button'
      variant='outline'
      className={cn(
        'bg-card text-muted-foreground focus-visible:ring-ring @container/search flex h-9 w-9 flex-none justify-center gap-2 rounded-md px-1 focus-visible:ring-2 focus-visible:ring-inset sm:w-36 lg:w-44',
        className
      )}
      onClick={(event) => {
        // The launcher is mounted outside this trigger's subtree.
        event.currentTarget.focus({ preventScroll: true })
        setOpen(true)
      }}
      aria-label={resolvedPlaceholder}
      aria-expanded={open}
      aria-haspopup='dialog'
      aria-keyshortcuts='Control+K Meta+K'
    >
      <SearchIcon aria-hidden='true' className='size-4' />
      <span className='hidden min-w-0 flex-1 truncate ps-0.5 text-start @min-[6rem]/search:block'>
        {resolvedPlaceholder}
      </span>
      <Kbd
        className='border-border bg-background me-0.5 hidden shrink-0 border px-1.5 text-[10px] @min-[6rem]/search:inline-flex pointer-coarse:hidden'
        aria-hidden='true'
      >
        {getPreferredSearchModifier()} K
      </Kbd>
    </Button>
  )
}
