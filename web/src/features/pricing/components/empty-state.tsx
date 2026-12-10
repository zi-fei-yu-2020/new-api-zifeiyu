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
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'

export interface EmptyStateProps {
  searchQuery?: string
  hasActiveFilters: boolean
  onClearFilters: () => void
}

export function EmptyState(props: EmptyStateProps) {
  const { t } = useTranslation()
  const hasSearch = Boolean(props.searchQuery?.trim())

  return (
    <Empty className='bg-card min-h-56 border sm:min-h-64'>
      <EmptyHeader>
        <EmptyMedia variant='icon'>
          <Search aria-hidden='true' />
        </EmptyMedia>
        <EmptyTitle role='heading' aria-level={3}>
          {t('No models found')}
        </EmptyTitle>
        <EmptyDescription className='[overflow-wrap:anywhere]'>
          {hasSearch
            ? t(
                'No results for "{{query}}". Try adjusting your search or filters.',
                { query: props.searchQuery }
              )
            : t('No models match your current filters.')}
        </EmptyDescription>
      </EmptyHeader>

      {(props.hasActiveFilters || hasSearch) && (
        <EmptyContent>
          <Button variant='outline' size='sm' onClick={props.onClearFilters}>
            {t('Clear all filters')}
          </Button>
        </EmptyContent>
      )}
    </Empty>
  )
}
