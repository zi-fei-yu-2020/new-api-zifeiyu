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
import { useState } from 'react'
import { compile } from 'tailwindcss'
import { expect, onTestFinished, test, vi } from 'vitest'

import { ModelGroupSelector } from '@/components/model-group-selector'
import { Label } from '@/components/ui/label'

const models = [
  { label: 'Fast', value: 'fast' },
  { label: 'Balanced', value: 'balanced' },
  { label: 'Reasoning', value: 'reasoning' },
]
const groups = [
  { label: 'Standard', value: 'standard' },
  { label: 'Batch', value: 'batch' },
]

function Selector(props: {
  disabled?: boolean
  onModelChange?: (value: string) => void
}) {
  const [group, setGroup] = useState('standard')
  return (
    <ModelGroupSelector
      disabled={props.disabled}
      groups={groups}
      models={models}
      onGroupChange={setGroup}
      onModelChange={props.onModelChange ?? (() => {})}
      selectedGroup={group}
      selectedModel='reasoning'
    />
  )
}

test('keeps the applied model identifiable until a highlighted option is confirmed with the keyboard', async () => {
  const user = userEvent.setup()
  const onModelChange = vi.fn()
  render(<Selector onModelChange={onModelChange} />)

  const trigger = screen.getByRole('combobox', { name: /Reasoning/ })
  await user.tab()
  expect(trigger).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(trigger).toHaveAttribute('aria-expanded', 'true')

  await user.click(await screen.findByPlaceholderText('Search models...'))
  await screen.findByRole('option', { name: 'Fast', selected: true })
  await user.keyboard('{ArrowDown}')
  const highlighted = screen.getByRole('option', {
    name: 'Balanced',
    selected: true,
  })
  const applied = screen.getByRole('option', {
    name: 'Reasoning',
    selected: false,
  })
  const idle = screen.getByRole('option', { name: 'Fast', selected: false })
  expect(applied).toHaveAttribute('aria-current', 'true')
  expect(highlighted).not.toHaveAttribute('aria-current')
  expect(onModelChange).not.toHaveBeenCalled()

  const styles = await compile(
    '@theme inline { --color-primary: #365d8c; --color-ring: #365d8c; --color-accent: #eef0f2; --color-foreground: #202a35; --color-muted-foreground: #465362; } @tailwind utilities;'
  )
  const style = document.createElement('style')
  style.textContent = styles.build([
    ...idle.classList,
    ...highlighted.classList,
    ...applied.classList,
  ])
  document.head.append(style)
  onTestFinished(() => style.remove())

  expect(idle).toHaveStyle({
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderColor: 'rgba(0, 0, 0, 0)',
  })
  expect(highlighted).toHaveStyle({
    backgroundColor: '#eef0f2',
    borderColor: '#365d8c',
  })
  expect(applied).toHaveStyle({
    color: '#365d8c',
    borderColor: 'rgba(0, 0, 0, 0)',
  })

  await user.keyboard('{Enter}')
  expect(onModelChange).toHaveBeenCalledWith('balanced')
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
})

test('pressing a group with the keyboard updates the applied group in the open selector', async () => {
  const user = userEvent.setup()
  render(<Selector />)

  const trigger = screen.getByRole('combobox', { name: /Reasoning/ })
  await user.click(trigger)
  const standard = await screen.findByRole('button', { name: 'Standard' })
  const batch = screen.getByRole('button', { name: 'Batch' })
  expect(standard).toHaveAttribute('aria-pressed', 'true')
  expect(batch).toHaveAttribute('aria-pressed', 'false')

  batch.focus()
  await user.keyboard(' ')
  expect(batch).toHaveFocus()
  expect(batch).toHaveAttribute('aria-pressed', 'true')
  expect(standard).toHaveAttribute('aria-pressed', 'false')
  expect(trigger).toHaveAttribute('aria-expanded', 'true')
})

test('uses the associated label as the trigger name while showing the selected model', () => {
  render(
    <Label>
      <span className='sr-only'>Model</span>
      <Selector />
    </Label>
  )

  expect(screen.getByRole('combobox', { name: 'Model' })).toHaveTextContent(
    'Reasoning'
  )
})

test('skips the disabled selector when tabbing through the page', async () => {
  const user = userEvent.setup()
  render(
    <>
      <Selector disabled />
      <button type='button'>Next control</button>
    </>
  )

  const trigger = screen.getByRole('combobox', { name: /Reasoning/ })
  await user.tab()
  expect(screen.getByRole('button', { name: 'Next control' })).toHaveFocus()
  expect(trigger).toBeDisabled()
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
})
