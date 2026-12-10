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
import { expect, test } from 'vitest'

import { ROLE } from '@/lib/roles'

import { ProfileHeader } from '../components/profile-header'
import type { UserProfile } from '../types'

const profile = {
  id: 4186,
  username: 'engineering_release_automation',
  display_name: 'EngineeringReleaseAutomationAndObservability',
  email: 'engineering-release-automation@internal.example',
  role: ROLE.USER,
  group: 'engineering-platform-and-infrastructure',
  quota: 1000000,
  used_quota: 500000,
  request_count: 21,
  status: 1,
  aff_count: 0,
  aff_quota: 0,
  aff_history_quota: 0,
  created_time: 0,
} satisfies UserProfile

test('long account details wrap and existing usage values appear in a labeled list', () => {
  render(<ProfileHeader profile={profile} loading={false} />)

  expect(
    screen.getByRole('heading', { name: profile.display_name })
  ).toHaveClass('wrap-anywhere')
  expect(screen.getByText(profile.email)).toHaveClass('wrap-anywhere')
  expect(screen.getByText(profile.group)).toBeVisible()
  expect(screen.getByText('User', { exact: true })).toBeVisible()
  const usage = within(screen.getByLabelText('Usage'))
  expect(usage.getByText('Current Balance')).toBeVisible()
  expect(usage.getByText('Total Usage')).toBeVisible()
  expect(usage.getByText('API Requests')).toBeVisible()
  expect(usage.getByText('21')).toBeVisible()
})

test('copying the account ID by keyboard puts the original identifier on the clipboard', async () => {
  const user = userEvent.setup()
  render(<ProfileHeader profile={profile} loading={false} />)

  await user.tab()
  expect(
    screen.getByRole('button', { name: 'Copy to clipboard' })
  ).toHaveFocus()
  await user.keyboard('{Enter}')

  expect(await navigator.clipboard.readText()).toBe('4186')
})
