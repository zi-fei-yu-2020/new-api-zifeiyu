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
import userEvent from '@testing-library/user-event'
import { compile } from 'tailwindcss'
import { expect, it, onTestFinished, vi } from 'vitest'

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from '../input-group'

const utilities = await compile(
  '@theme inline { --color-card: #fff; --color-muted: #eee; --color-input: #888; --color-ring: #315c92; --color-destructive: #b42318; } @tailwind utilities;'
)

function applyControlStyles(element: HTMLElement) {
  const style = document.createElement('style')
  style.textContent = utilities.build([...element.classList])
  document.head.append(style)
  onTestFinished(() => style.remove())
}

it('keeps an empty editor visually enabled when only Send is disabled', async () => {
  const user = userEvent.setup()
  const onTools = vi.fn()
  render(
    <InputGroup aria-label='Composer'>
      <InputGroupTextarea aria-label='Message' />
      <InputGroupAddon align='block-end'>
        <InputGroupButton disabled type='submit'>
          Send
        </InputGroupButton>
        <InputGroupButton onClick={onTools}>Tools</InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )

  const composer = screen.getByRole('group', { name: 'Composer' })
  applyControlStyles(composer)
  expect(composer).toHaveStyle({ backgroundColor: '#fff', opacity: '1' })
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  await user.type(screen.getByRole('textbox', { name: 'Message' }), 'hello')
  expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('hello')
  await user.click(screen.getByRole('button', { name: 'Tools' }))
  expect(onTools).toHaveBeenCalledOnce()
})

it.each([
  { name: 'input', Control: InputGroupInput },
  { name: 'textarea', Control: InputGroupTextarea },
])(
  'mutes the surface when $name is disabled and keeps Stop available',
  async ({ Control }) => {
    const user = userEvent.setup()
    const onStop = vi.fn()
    render(
      <InputGroup aria-label='Composer'>
        <Control aria-label='Message' disabled />
        <InputGroupAddon>
          <InputGroupButton onClick={onStop}>Stop</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    )

    const composer = screen.getByRole('group', { name: 'Composer' })
    applyControlStyles(composer)
    expect(composer).toHaveStyle({ backgroundColor: '#eee', opacity: '1' })
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Stop' }))
    expect(onStop).toHaveBeenCalledOnce()
  }
)

it.each([
  { variant: 'default', name: 'Save', ring: '#315c92' },
  { variant: 'destructive', name: 'Delete', ring: '#b42318' },
] as const)(
  'shows a solid focus ring when tabbing to $name',
  async ({ variant, name, ring }) => {
    const user = userEvent.setup()
    render(
      <InputGroup>
        <InputGroupInput aria-label='Message' />
        <InputGroupAddon align='block-end'>
          <InputGroupButton variant={variant}>{name}</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    )

    const action = screen.getByRole('button', { name })
    await user.tab()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveFocus()
    await user.tab()
    expect(action).toHaveFocus()
    applyControlStyles(action)
    expect(getComputedStyle(action).getPropertyValue('--tw-ring-color')).toBe(
      ring
    )
  }
)
