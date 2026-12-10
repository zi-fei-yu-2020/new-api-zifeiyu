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
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientImportDialog } from '../client-import-dialog'

let queryClient: QueryClient

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
})

afterEach(() => {
  queryClient.clear()
})

function renderDialog(
  models = ['gpt-5.4', 'claude-sonnet-4-6'],
  overrides: Partial<ComponentProps<typeof ClientImportDialog>> = {},
  address = 'https://gateway.example/tenant/'
) {
  const onClose = vi.fn()
  const resolveKey = vi.fn().mockResolvedValue('sk-synthetic+key&only')
  queryClient.setQueryData(['status'], { server_address: address })
  queryClient.setQueryData(['user-models-ccswitch'], {
    success: true,
    data: models,
  })
  const view = render(
    <QueryClientProvider client={queryClient}>
      <ClientImportDialog
        initialClient='cc-switch'
        token={{ id: 23, name: '翻译 & 测试' }}
        resolveKey={resolveKey}
        loadingKey={false}
        onClose={onClose}
        {...overrides}
      />
    </QueryClientProvider>
  )
  return { ...view, resolveKey, onClose }
}

describe('CC Switch model selection', () => {
  it.each(['Claude', 'Codex', 'Gemini'])(
    'opens %s models outside the clipping dialog and keeps the dialog open after selection',
    async (app) => {
      renderDialog()
      const user = userEvent.setup()
      await user.click(screen.getByRole('radio', { name: app }))
      const input = screen.getByRole('combobox', { name: 'Primary Model' })

      await user.click(input)

      expect(input).toHaveAttribute('aria-expanded', 'true')
      const list = await screen.findByRole('listbox')
      const dialog = screen.getByRole('dialog', { name: 'Import API key' })
      // The dialog is translated and clips overflow. Its popup must escape
      // that containing block to remain aligned and fully visible.
      expect(dialog).not.toContainElement(list)
      await user.click(screen.getByRole('option', { name: 'gpt-5.4' }))
      await waitFor(() => expect(input).toHaveValue('gpt-5.4'))
      expect(input).toHaveAttribute('aria-expanded', 'false')
      expect(dialog).toBeVisible()
    }
  )

  it('filters model names and supports keyboard selection and Escape without closing the dialog', async () => {
    renderDialog()
    const user = userEvent.setup()
    await user.click(screen.getByRole('radio', { name: 'Codex' }))
    const input = screen.getByRole('combobox', { name: 'Primary Model' })
    await user.click(input)
    await user.type(input, 'sonnet')

    expect(
      screen.queryByRole('option', { name: 'gpt-5.4' })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('option', { name: 'claude-sonnet-4-6' })
    ).toBeVisible()
    await user.keyboard('{ArrowDown}{Enter}')
    await waitFor(() => expect(input).toHaveValue('claude-sonnet-4-6'))
    await user.click(input)
    await user.keyboard('{Escape}')

    expect(input).toHaveValue('claude-sonnet-4-6')
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('shows an empty result when no models are available and updates an open dropdown when models arrive', async () => {
    renderDialog([])
    const user = userEvent.setup()
    await user.click(screen.getByRole('radio', { name: 'Codex' }))
    const input = screen.getByRole('combobox', { name: 'Primary Model' })
    await user.click(screen.getByRole('button', { name: 'Primary Model' }))

    expect(await screen.findByText('No models found')).toBeVisible()
    await act(async () => {
      queryClient.setQueryData(['user-models-ccswitch'], {
        success: true,
        data: ['gpt-5.4'],
      })
    })
    await user.click(await screen.findByRole('option', { name: 'gpt-5.4' }))
    await waitFor(() => expect(input).toHaveValue('gpt-5.4'))
  })

  it('lets users edit the provider name without opening a model dropdown', async () => {
    renderDialog()
    const user = userEvent.setup()
    const input = screen.getByRole('textbox', { name: 'Name' })

    await user.clear(input)
    await user.type(input, 'Development')

    expect(input).toHaveValue('Development')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})

it('imports a named Magpie provider for the chosen key without requiring a model', async () => {
  const user = userEvent.setup()
  const launch = vi.spyOn(window, 'open').mockReturnValue(null)
  const { resolveKey, onClose } = renderDialog(
    [],
    {},
    'https://gateway.example:8443/team/v1/'
  )
  await user.click(screen.getByRole('tab', { name: 'Magpie' }))
  expect(
    screen.queryByRole('combobox', { name: 'Primary Model' })
  ).not.toBeInTheDocument()
  const name = screen.getByRole('textbox', { name: 'Name' })
  expect(name).toHaveValue('翻译 & 测试')
  await user.clear(name)
  expect(screen.getByRole('button', { name: 'Open Magpie' })).toBeDisabled()
  await user.type(name, '团队 A & B')
  expect(resolveKey).not.toHaveBeenCalled()
  const download = screen.getByRole('link', { name: 'Download Magpie' })
  expect(download).toHaveAttribute('href', 'https://usemagpie.ai/download')
  expect(download).toHaveAttribute('rel', 'noopener noreferrer')
  const persisted = { ...localStorage }
  await user.click(screen.getByRole('button', { name: 'Open Magpie' }))
  expect(resolveKey).toHaveBeenCalledExactlyOnceWith(23)
  expect(launch).toHaveBeenCalledExactlyOnceWith(
    expect.any(String),
    '_self',
    'noopener,noreferrer'
  )
  const link = new URL(String(launch.mock.calls[0][0]))
  expect(link.protocol).toBe('magpie:')
  expect(link.host).toBe('import')
  expect(Object.fromEntries(link.searchParams)).toEqual({
    id: 'new-api-gateway-example-8443-team-23',
    name: '团队 A & B',
    chat: 'https://gateway.example:8443/team/v1',
    responses: 'https://gateway.example:8443/team/v1',
    anthropic: 'https://gateway.example:8443/team',
    gemini: 'https://gateway.example:8443/team/v1beta',
    key: 'sk-synthetic+key&only',
  })
  expect(document.body).not.toHaveTextContent('sk-synthetic')
  expect({ ...localStorage }).toEqual(persisted)
  expect(onClose).toHaveBeenCalledOnce()
})

it.each([
  ['Claude', 'claude', 'https://gateway.example/tenant'],
  ['Codex', 'codex', 'https://gateway.example/tenant/v1'],
  ['Gemini', 'gemini', 'https://gateway.example/tenant'],
])(
  'preserves the %s CC Switch import after switching back from Magpie',
  async (label, app, endpoint) => {
    const user = userEvent.setup()
    const launch = vi.spyOn(window, 'open').mockReturnValue(null)
    renderDialog()
    await user.click(screen.getByRole('radio', { name: label }))
    await user.click(screen.getByRole('button', { name: 'Open CC Switch' }))
    expect(launch).not.toHaveBeenCalled()
    await user.click(screen.getByRole('combobox', { name: 'Primary Model' }))
    await user.click(await screen.findByRole('option', { name: 'gpt-5.4' }))
    if (app === 'claude') {
      await user.click(screen.getByRole('combobox', { name: 'Sonnet Model' }))
      await user.click(
        await screen.findByRole('option', { name: 'claude-sonnet-4-6' })
      )
    }
    await user.click(screen.getByRole('tab', { name: 'Magpie' }))
    await user.click(screen.getByRole('tab', { name: 'CC Switch' }))
    await user.click(screen.getByRole('button', { name: 'Open CC Switch' }))
    const link = new URL(String(launch.mock.calls[0][0]))
    expect(`${link.protocol}//${link.host}${link.pathname}`).toBe(
      'ccswitch://v1/import'
    )
    expect(Object.fromEntries(link.searchParams)).toEqual({
      app,
      endpoint,
      model: 'gpt-5.4',
      name: `My ${label}`,
      resource: 'provider',
      apiKey: 'sk-synthetic+key&only',
      enabled: 'true',
      homepage: 'https://gateway.example/tenant',
      ...(app === 'claude' ? { sonnetModel: 'claude-sonnet-4-6' } : {}),
    })
  }
)

it.each([
  'http://public.example',
  'http://127.0.0.1.attacker.example',
  'https://user:password@gateway.example',
  'https://gateway.example/?unsafe=1',
  'ftp://gateway.example',
])(
  'rejects an unsupported Magpie base address before looking up a key (%s)',
  async (address) => {
    const { resolveKey } = renderDialog(
      [],
      { initialClient: 'magpie' },
      address
    )
    expect(screen.getByRole('alert')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Open Magpie' })).toBeDisabled()
    expect(resolveKey).not.toHaveBeenCalled()
  }
)

it('does not open a native client after a key lookup fails or the user cancels a pending lookup', async () => {
  const user = userEvent.setup()
  const launch = vi.spyOn(window, 'open').mockReturnValue(null)
  let finishLookup: (key: string) => void = () => {}
  const pending = new Promise<string>((resolve) => {
    finishLookup = resolve
  })
  const resolveKey = vi
    .fn()
    .mockResolvedValueOnce(null)
    .mockReturnValueOnce(pending)
  const { onClose } = renderDialog(
    [],
    { initialClient: 'magpie', resolveKey },
    'http://192.168.1.40:3000/'
  )
  const submit = screen.getByRole('button', { name: 'Open Magpie' })
  await user.click(submit)
  expect(onClose).not.toHaveBeenCalled()
  expect(launch).not.toHaveBeenCalled()
  await user.click(submit)
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  await act(async () => {
    finishLookup('sk-cancelled-test-key')
    await pending
  })
  expect(resolveKey).toHaveBeenCalledTimes(2)
  expect(launch).not.toHaveBeenCalled()
})
