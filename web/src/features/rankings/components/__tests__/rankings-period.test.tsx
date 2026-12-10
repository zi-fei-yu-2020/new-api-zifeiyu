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
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { RankingsHero } from '../rankings-hero'

it('keeps the current period selected while arrow keys move focus, then activates the focused period on Enter', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  const { rerender } = render(
    <RankingsHero period='week' onPeriodChange={onChange} />
  )
  const tabs = within(screen.getByRole('tablist', { name: 'Period' }))
  const week = tabs.getByRole('tab', { name: 'Week', selected: true })
  const month = tabs.getByRole('tab', { name: 'Month', selected: false })
  expect(week).toHaveClass('min-h-11', 'whitespace-normal')
  expect(week).toHaveClass('data-active:text-card-foreground')

  await user.tab()
  expect(week).toHaveFocus()
  await user.keyboard('{ArrowRight}')

  expect(month).toHaveFocus()
  expect(week).toHaveAttribute('aria-selected', 'true')
  expect(onChange).not.toHaveBeenCalled()

  await user.keyboard('{Enter}')

  expect(onChange).toHaveBeenCalledExactlyOnceWith('month')
  rerender(<RankingsHero period='month' onPeriodChange={onChange} />)
  expect(month).toHaveAttribute('aria-selected', 'true')
})
