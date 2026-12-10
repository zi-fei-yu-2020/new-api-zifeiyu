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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import { STATUS_QUERY_KEY } from '@/lib/status-query'

import { LegalDocument } from '../legal-document'
import type { LegalDocumentResponse } from '../types'

const policyHtml = '<article><h1>Custom policy</h1></article>'

function renderLegalDocument(response: LegalDocumentResponse) {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  queryClient.setQueryData(STATUS_QUERY_KEY, {})
  queryClient.setQueryData(['notice'], { success: true, data: '' })
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <LegalDocument
          title='Privacy Policy'
          queryKey='privacy-policy'
          fetchDocument={async () => response}
          emptyMessage='There is no policy.'
        />
      ),
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

it('keeps configured HTML isolated when the document is available', async () => {
  const { container } = renderLegalDocument({
    success: true,
    message: '',
    data: policyHtml,
  })

  await waitFor(() => {
    const isolatedHost = [...container.querySelectorAll('div')].find(
      (element) => element.shadowRoot?.querySelector('article h1')
    )
    expect(isolatedHost?.shadowRoot?.querySelector('h1')).toHaveTextContent(
      'Custom policy'
    )
  })
  expect(screen.queryByRole('heading', { name: 'Privacy Policy' })).toBeNull()
})

it('shows the server fallback when a failed response includes an HTML document', async () => {
  const { container } = renderLegalDocument({
    success: false,
    message: 'The policy is unavailable.',
    data: policyHtml,
  })

  expect(await screen.findByText('The policy is unavailable.')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible()
  expect(
    [...container.querySelectorAll('div')].some((element) => element.shadowRoot)
  ).toBe(false)
})

it('keeps the external policy action beside its title and opens in its own tab', async () => {
  const url = 'https://example.com/privacy'
  renderLegalDocument({ success: true, message: '', data: url })
  const main = within(await screen.findByRole('main'))
  const link = await main.findByRole('link', { name: 'View document' })
  expect(main.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible()
  expect(link).toHaveAttribute('href', url)
  expect(link).toHaveAttribute('target', '_blank')
  expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  expect(link).toHaveClass('min-h-11', 'whitespace-normal')
})
