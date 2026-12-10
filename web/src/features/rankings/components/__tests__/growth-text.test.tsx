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
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { GrowthText } from '../growth-text'

it.each([
  { value: 303, label: '↑303%', tone: 'text-success-emphasis' },
  { value: -12.4, label: '↓12.4%', tone: 'text-destructive-emphasis' },
  { value: 0, label: '0%', tone: 'text-muted-foreground' },
])(
  'renders $value with its direction and matching emphasis',
  ({ value, label, tone }) => {
    render(<GrowthText value={value} />)

    const change = screen.getByText(label)
    expect(change).toBeVisible()
    expect(change).toHaveClass(tone)
  }
)
