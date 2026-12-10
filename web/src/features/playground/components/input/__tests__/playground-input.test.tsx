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
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps, ReactNode } from 'react'
import { expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'

import { DEFAULT_CONFIG, DEFAULT_PARAMETER_ENABLED } from '../../../constants'
import { PlaygroundChat } from '../../chat/playground-chat'
import { PlaygroundWorkspace } from '../playground-workspace'

function Wrapper({ children }: { children: ReactNode }) {
  return <TooltipProvider>{children}</TooltipProvider>
}

function inputProps(): ComponentProps<typeof PlaygroundWorkspace> {
  return {
    children: null,
    config: DEFAULT_CONFIG,
    groupValue: 'default',
    groups: [{ label: 'Default', value: 'default', ratio: 1 }],
    models: [
      { label: 'Model one', value: 'first' },
      { label: 'Model two', value: 'second' },
    ],
    modelValue: 'first',
    onConfigChange: vi.fn(),
    onGroupChange: vi.fn(),
    onModelChange: vi.fn(),
    onParameterEnabledChange: vi.fn(),
    onSubmit: vi.fn(),
    onStop: vi.fn(),
    parameterEnabled: DEFAULT_PARAMETER_ENABLED,
  }
}

it('uses one model picker and preserves the draft when switching models', async () => {
  const user = userEvent.setup()
  const props = inputProps()
  const { rerender } = render(<PlaygroundWorkspace {...props} />, {
    wrapper: Wrapper,
  })
  const draft = screen.getByRole('textbox', { name: 'Ask anything' })
  await user.type(draft, 'Compare the outputs')

  const picker = screen.getByRole('combobox', { name: 'Model' })
  expect(picker).toHaveTextContent('Model one')
  await user.click(picker)
  await user.click(await screen.findByRole('option', { name: /Model two/ }))
  expect(props.onModelChange).toHaveBeenCalledExactlyOnceWith('second')
  rerender(<PlaygroundWorkspace {...props} modelValue='second' />)
  expect(picker).toHaveTextContent('Model two')
  expect(draft).toHaveValue('Compare the outputs')
  expect(props.onSubmit).not.toHaveBeenCalled()
})

it('preserves multiline input, sends with Enter and stops generation without submitting', async () => {
  const user = userEvent.setup()
  const props = inputProps()
  const { rerender } = render(<PlaygroundWorkspace {...props} />, {
    wrapper: Wrapper,
  })
  const draft = screen.getByRole('textbox', { name: 'Ask anything' })
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()

  await user.type(draft, 'First line{Shift>}{Enter}{/Shift}Second line')
  expect(draft).toHaveValue('First line\nSecond line')
  expect(props.onSubmit).not.toHaveBeenCalled()
  await user.keyboard('{Enter}')
  expect(props.onSubmit).toHaveBeenCalledExactlyOnceWith(
    'First line\nSecond line'
  )
  expect(draft).toHaveValue('')

  rerender(
    <PlaygroundWorkspace {...props} disabled isGenerating>
      <PlaygroundChat
        isGenerating
        messages={[
          {
            key: 'answer',
            from: 'assistant',
            status: 'loading',
            versions: [{ id: 'answer', content: '' }],
          },
        ]}
      />
    </PlaygroundWorkspace>
  )
  expect(draft).toBeDisabled()
  expect(screen.getByRole('combobox', { name: 'Model' })).toBeDisabled()
  const conversation = screen.getByRole('log', { name: 'Conversation' })
  expect(within(conversation).getByRole('status')).toHaveTextContent(
    'Responding...'
  )
  await user.click(screen.getByRole('button', { name: 'Stop' }))
  expect(props.onStop).toHaveBeenCalledOnce()
  expect(props.onSubmit).toHaveBeenCalledOnce()
})

it('keeps the draft and long conversation in place while changing a parameter', async () => {
  const user = userEvent.setup()
  const props = inputProps()
  const answer = 'abcdefghijklmnop'.repeat(40)
  render(
    <PlaygroundWorkspace {...props}>
      <PlaygroundChat
        messages={[
          {
            key: 'answer',
            from: 'assistant',
            status: 'complete',
            durationMs: 1200,
            versions: [{ id: 'answer', content: answer }],
          },
        ]}
      />
    </PlaygroundWorkspace>,
    { wrapper: Wrapper }
  )
  const conversation = screen.getByRole('log', { name: 'Conversation' })
  expect(within(conversation).getByText(answer)).toBeVisible()
  const draft = screen.getByRole('textbox', { name: 'Ask anything' })
  await user.type(draft, 'Compare these responses')

  const settings = screen.getByRole('button', { name: 'Parameters' })
  await user.click(settings)
  const temperature = await screen.findByRole('switch', {
    name: 'Enable Temperature',
  })
  expect(temperature).toBeChecked()
  await user.click(temperature)
  expect(props.onParameterEnabledChange).toHaveBeenCalledExactlyOnceWith(
    'temperature',
    false
  )
  await user.keyboard('{Escape}')

  expect(settings).toHaveAttribute('aria-expanded', 'false')
  expect(draft).toHaveValue('Compare these responses')
  expect(within(conversation).getByText(answer)).toBeVisible()
  expect(within(conversation).getByText('Response time: 1.20s')).toBeVisible()
  expect(props.onSubmit).not.toHaveBeenCalled()
})

it('labels the adjustable sliders in the phone parameter sheet and restores focus when it closes', async () => {
  vi.stubGlobal('innerWidth', 320)
  const props = inputProps()
  const user = userEvent.setup()

  try {
    render(<PlaygroundWorkspace {...props} />, { wrapper: Wrapper })
    const settings = screen.getByRole('button', { name: 'Parameters' })
    settings.focus()
    await user.keyboard('{Enter}')

    const sheet = await screen.findByRole('dialog', {
      name: 'Parameter settings',
    })
    const temperature = within(sheet).getByLabelText('Temperature', {
      selector: 'input[type="range"]',
    })
    const scroller = temperature.closest('.overflow-y-auto')
    expect(scroller).toContainElement(within(sheet).getByLabelText('Seed'))
    expect(scroller).not.toContainElement(
      within(sheet).getByRole('heading', { name: 'Parameter settings' })
    )
    fireEvent.keyDown(temperature, { key: 'ArrowRight' })
    expect(props.onConfigChange).toHaveBeenCalledExactlyOnceWith(
      'temperature',
      0.8
    )
    await user.keyboard('{Escape}')
    expect(settings).toHaveAttribute('aria-expanded', 'false')
    await waitFor(() => expect(settings).toHaveFocus())
  } finally {
    vi.unstubAllGlobals()
  }
})
