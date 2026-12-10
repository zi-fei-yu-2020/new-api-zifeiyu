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
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'

import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { AuthLayout } from '../auth-layout'
import { UserAuthForm } from '../sign-in/components/user-auth-form'
import type { SystemStatus } from '../types'

afterEach(() => {
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  useSystemConfigStore.persist.clearStorage()
})

function renderSignIn(status: SystemStatus = {}, desktopArtwork?: string) {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const config = useSystemConfigStore.getInitialState().config
  const systemName = 'Workspace'.repeat(8)
  useSystemConfigStore.setState({
    config: { ...config, systemName },
    loading: false,
    loadedLogoUrl: config.logo,
  })
  const queryClient = new QueryClient()
  queryClient.setQueryData(STATUS_QUERY_KEY, status)
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <AuthLayout desktopArtwork={desktopArtwork}>
          <UserAuthForm />
        </AuthLayout>
      ),
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return systemName
}

it('wraps a long workspace name and keeps the home link before the form in keyboard order', async () => {
  const systemName = renderSignIn()
  const brand = await screen.findByRole('banner')
  const home = within(brand).getByRole('link')
  expect(home).toHaveAttribute('href', '/')
  expect(within(brand).getByText(systemName)).toHaveClass('wrap-anywhere')

  const user = userEvent.setup()
  await user.tab()
  expect(home).toHaveFocus()
  await user.tab()
  expect(
    screen.getByRole('textbox', { name: 'Username or Email' })
  ).toHaveFocus()
})

it('fits the entire desktop login illustration inside its 3:2 frame', async () => {
  renderSignIn({}, '/gateway.webp')
  const main = await screen.findByRole('main')
  const picture = main.querySelector('picture')

  expect(picture).toHaveClass('aspect-3/2')
  expect(picture?.querySelector('img')).toHaveClass('object-contain')
})

it('keeps the optional login artwork out of the mobile request and focus order', async () => {
  const { default: artwork } = await import('@/assets/gateway-still.webp')
  renderSignIn({}, artwork)
  const main = await screen.findByRole('main')
  const source = main.querySelector('picture source')
  expect(source).toHaveAttribute('media', '(min-width: 64rem)')
  expect(source).toHaveAttribute('srcset', artwork)
  expect(main.querySelector('picture img')).not.toHaveAttribute('src')
  expect(within(main).queryByRole('img')).not.toBeInTheDocument()
  expect(within(main).getByRole('button', { name: 'Sign in' })).toBeVisible()
})

it('associates the validation message with the password field when the password is empty', async () => {
  renderSignIn()
  const user = userEvent.setup()
  await user.type(
    await screen.findByRole('textbox', { name: 'Username or Email' }),
    'example'
  )
  await user.click(screen.getByRole('button', { name: 'Sign in' }))

  const password = screen.getByLabelText('Password', { exact: true })
  expect(password).toBeInvalid()
  expect(password).toHaveAccessibleDescription('Please enter your password')
})

it('lets a long configured provider name wrap and keeps consent links available', async () => {
  const provider = 'ExampleOrganization'.repeat(4)
  renderSignIn({
    oidc_enabled: true,
    oidc_display_name: provider,
    user_agreement_enabled: true,
    privacy_policy_enabled: true,
  })
  const providerButton = await screen.findByRole('button', {
    name: `Continue with ${provider}`,
  })
  expect(providerButton).toHaveClass('whitespace-normal', 'wrap-anywhere')
  expect(providerButton).toBeDisabled()
  expect(screen.getByRole('link', { name: 'User Agreement' })).toHaveAttribute(
    'href',
    '/user-agreement'
  )
  expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
    'href',
    '/privacy-policy'
  )

  await userEvent.setup().click(screen.getByRole('checkbox'))
  expect(providerButton).toBeEnabled()
})
