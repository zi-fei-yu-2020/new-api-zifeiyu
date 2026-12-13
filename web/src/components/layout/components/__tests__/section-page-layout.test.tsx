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
import { expect, test } from 'vitest'

import { PageFooterPortal } from '../page-footer'
import { SectionPageLayout } from '../section-page-layout'

test.each([
  { fixedContent: false, overflow: 'overflow-auto' },
  { fixedContent: true, overflow: 'overflow-hidden' },
])(
  'keeps the header and pagination outside the content pane with $overflow',
  ({ fixedContent, overflow }) => {
    render(
      <SectionPageLayout fixedContent={fixedContent} stackActionsOnMobile>
        <SectionPageLayout.Title>
          Subscription Management
        </SectionPageLayout.Title>
        <SectionPageLayout.Actions>
          <button type='button'>Add plan</button>
        </SectionPageLayout.Actions>
        <SectionPageLayout.Content>
          <section aria-label='Subscription plans' />
          <PageFooterPortal>
            <button type='button'>Next page</button>
          </PageFooterPortal>
        </SectionPageLayout.Content>
      </SectionPageLayout>
    )

    const heading = screen.getByRole('heading', {
      name: 'Subscription Management',
    })
    const action = screen.getByRole('button', { name: 'Add plan' })
    const content = screen.getByRole('region', { name: 'Subscription plans' })
    const pagination = screen.getByRole('button', { name: 'Next page' })
    const contentPane = content.parentElement

    expect(heading.closest('header')).toContainElement(action)
    expect(heading.parentElement).toHaveClass('max-sm:basis-full')
    expect(contentPane).toHaveClass(overflow, 'flex', 'flex-col')
    expect(contentPane).not.toContainElement(pagination)
  }
)
