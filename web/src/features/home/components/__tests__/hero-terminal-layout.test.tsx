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
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'

import { HeroTerminalDemo } from '../hero-terminal-demo'
import { Hero } from '../sections/hero'

it('keeps long endpoints readable when a terminal example is selected by keyboard', async () => {
  const user = userEvent.setup()
  render(<HeroTerminalDemo heading='Docs' />)
  const demo = within(screen.getByRole('region', { name: 'Docs' }))

  const chat = demo.getByRole('button', { name: 'Chat', pressed: true })
  expect(chat).toBeVisible()
  expect(chat).toHaveClass('border-primary')

  const gemini = demo.getByRole('button', { name: 'Gemini', pressed: false })
  for (const name of ['Chat', 'Responses', 'Claude', 'Gemini']) {
    await user.tab()
    expect(demo.getByRole('button', { name })).toHaveFocus()
  }
  expect(gemini).toHaveFocus()
  await user.keyboard('{Enter}')
  const endpoint = await demo.findByText(
    '/v1beta/models/{model}:generateContent',
    { selector: 'code' }
  )

  expect(gemini).toHaveAttribute('aria-pressed', 'true')
  expect(gemini).toHaveClass('border-primary')
  expect(chat).toHaveAttribute('aria-pressed', 'false')
  expect(chat).not.toHaveClass('border-primary')
  expect(endpoint).toHaveClass('wrap-anywhere')
  expect(endpoint).not.toHaveClass('truncate')
  expect(demo.getByRole('heading', { name: 'Request' })).toBeVisible()
  expect(demo.getByRole('heading', { name: 'Response' })).toBeVisible()
})

it('copies the selected protocol endpoint and keeps that protocol selected', async () => {
  const user = userEvent.setup()
  render(<HeroTerminalDemo heading='API examples' />)
  const demo = within(screen.getByRole('region', { name: 'API examples' }))

  await user.click(demo.getByRole('button', { name: 'Responses' }))
  await user.click(demo.getByRole('button', { name: 'Copy endpoint path' }))

  expect(await navigator.clipboard.readText()).toBe('/v1/responses')
  expect(demo.getByRole('button', { name: 'Responses' })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
})

async function renderHero(signedIn = false) {
  const root = createRootRoute()
  const home = createRoute({
    getParentRoute: () => root,
    path: '/',
    component: () => <Hero isAuthenticated={signedIn} />,
  })
  const router = createRouter({
    routeTree: root.addChildren([home]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  render(<RouterProvider router={router} />)
}

it('reserves the full centered artwork at both responsive resolutions', async () => {
  await renderHero()
  const image = screen.getByAltText('')

  expect(image).toHaveAttribute('width', '1536')
  expect(image).toHaveAttribute('height', '1024')
  expect(image).toHaveAttribute(
    'srcset',
    expect.stringMatching(/ 768w, .+ 1536w$/)
  )
  expect(image).toHaveAttribute(
    'sizes',
    expect.stringContaining('(min-width: 48rem)')
  )
  expect(image).toHaveAttribute('fetchpriority', 'high')
  expect(image).toHaveClass('object-contain', 'object-center')
  expect(image.parentElement).toHaveClass('aspect-3/2')
})

it.each([
  { signedIn: false, action: 'Get Started', destination: '/sign-up' },
  { signedIn: true, action: 'Go to Dashboard', destination: '/dashboard' },
])(
  'offers $action from the cover before the protocol examples',
  async ({ signedIn, action, destination }) => {
    await renderHero(signedIn)
    const mainAction = screen.getByRole('link', { name: action })
    const pricing = screen.getByRole('link', { name: 'View Pricing' })
    const user = userEvent.setup()

    expect(mainAction).toHaveAttribute('href', destination)
    expect(pricing).toHaveAttribute('href', '/pricing')
    await user.tab()
    expect(mainAction).toHaveFocus()
    await user.tab()
    expect(pricing).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Chat' })).toHaveFocus()
  }
)
