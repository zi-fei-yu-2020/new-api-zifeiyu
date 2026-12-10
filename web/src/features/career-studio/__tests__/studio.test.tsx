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
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'
import { useCareerStudioStore } from '@/stores/career-studio-store'

import { CareerStudio } from '..'

let client: QueryClient
const user = { id: 31, username: 'grad', role: 1, group: 'campus' }

function signIn(id: number) {
  useAuthStore.getState().auth.setUser({ ...user, id })
  useAuthStore.setState((state) => ({
    auth: {
      ...state.auth,
      accessToken: 'session',
      accessExpiresAt: Math.floor(Date.now() / 1000) + 3600,
    },
  }))
}

beforeEach(() => {
  localStorage.clear()
  useCareerStudioStore.setState({ workspaces: {}, completedDays: {} })
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  signIn(user.id)
  vi.spyOn(api, 'get').mockImplementation(async (url) => ({
    data: {
      success: true,
      data: url === '/api/user/models' ? ['coach-model'] : user,
    },
  }))
})
afterEach(() => {
  cleanup()
  client.clear()
  vi.restoreAllMocks()
  useAuthStore.getState().auth.reset()
})

function renderStudio() {
  return render(
    <QueryClientProvider client={client}>
      <CareerStudio />
    </QueryClientProvider>
  )
}

async function openChat() {
  renderStudio()
  await userEvent.click(screen.getByRole('tab', { name: 'Ask the coach' }))
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  )
  await screen.findByText(
    'AI features use your own models and are billed to your wallet like the Playground.'
  )
}

describe('Career Studio', () => {
  it('updates the daily completion count when toggling a task by keyboard', async () => {
    renderStudio()
    const today = screen.getByRole('region', { name: "Today's three tasks" })
    const task = await within(today).findByRole('button', {
      name: 'Paste your resume into the profile',
      pressed: false,
    })
    const progress = within(today).getByRole('progressbar', {
      name: "Today's three tasks",
    })
    expect(progress).toHaveAttribute('aria-valuenow', '0')
    expect(progress).toHaveAttribute('aria-valuemax', '3')
    task.focus()
    await userEvent.keyboard(' ')
    expect(task).toHaveAttribute('aria-pressed', 'true')
    expect(task).toHaveFocus()
    expect(progress).toHaveAttribute('aria-valuetext', '1 / 3')
    await userEvent.keyboard(' ')
    expect(task).toHaveAttribute('aria-pressed', 'false')
    expect(progress).toHaveAttribute('aria-valuenow', '0')

    for (const unfinished of within(today).getAllByRole('button', {
      pressed: false,
    })) {
      unfinished.focus()
      await userEvent.keyboard(' ')
    }
    expect(progress).toHaveAttribute('aria-valuetext', '3 / 3')
    expect(within(today).getByRole('status')).toHaveTextContent(
      'All three done. Well played today.'
    )

    const settings = screen.getByRole('complementary', { name: 'Model Voice' })
    expect(
      within(settings).getByRole('combobox', { name: 'Coaching model' })
    ).toBeVisible()
    expect(
      within(settings).getByRole('group', { name: 'Voice engine' })
    ).toBeVisible()
  })

  it('shows crisis support and sends nothing to the model when the user expresses suicidal thoughts', async () => {
    const post = vi.spyOn(api, 'post')
    await openChat()
    await userEvent.type(
      screen.getByLabelText('Message'),
      '找不到工作，真的不想活了'
    )
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    const notice = await screen.findByTestId('career-safety-crisis')
    expect(within(notice).getByText('12356')).toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()
  })

  it('replies through the relay and shows a support note for distress', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({
      data: {
        choices: [
          {
            message: { role: 'assistant', content: '先照顾好自己。' },
            finish_reason: 'stop',
          },
        ],
      },
    })
    await openChat()
    await userEvent.type(
      screen.getByLabelText('Message'),
      '连续被拒，我快崩溃了'
    )
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('先照顾好自己。')).toBeInTheDocument()
    expect(screen.getByRole('log', { name: 'Conversation' })).toHaveClass(
      'h-[50dvh]',
      'overflow-y-auto'
    )
    expect(screen.getByTestId('career-safety-distress')).toBeInTheDocument()
    expect(post).toHaveBeenCalledTimes(1)
  })

  it('keeps each account’s applications separate', async () => {
    useCareerStudioStore.getState().saveApplication(String(user.id), {
      id: 'a1',
      company: 'Acme',
      role: 'Backend',
      track: '',
      channel: '',
      status: 'applied',
      appliedOn: '2026-10-20',
      jd: '',
    })
    signIn(99)
    renderStudio()
    await userEvent.click(screen.getByRole('tab', { name: 'Applications' }))
    expect(screen.getByText('No applications yet')).toBeInTheDocument()
    expect(screen.queryByText('Acme')).not.toBeInTheDocument()
  })

  it('keeps each answer and its feedback when changing interview questions by keyboard', async () => {
    const topics = [
      'Describe a rollout you owned.',
      'How did you verify the rollback?',
    ]
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValueOnce({
        data: {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  questions: topics.map((question) => ({ question })),
                }),
              },
              finish_reason: 'stop',
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  score: 8,
                  strengths: ['Clear timeline'],
                }),
              },
              finish_reason: 'stop',
            },
          ],
        },
      })
    const actor = userEvent.setup()
    renderStudio()
    await actor.click(screen.getByRole('tab', { name: 'Mock interview' }))
    await actor.type(
      screen.getByRole('textbox', { name: 'Target role' }),
      'Platform engineer'
    )
    const start = screen.getByRole('button', { name: 'Start a mock interview' })
    await waitFor(() => expect(start).toBeEnabled())
    await actor.click(start)
    const picker = await screen.findByRole('group', {
      name: 'Interview questions',
    })
    const first = within(picker).getByRole('button', {
      name: topics[0],
      pressed: true,
    })
    await actor.type(
      screen.getByRole('textbox', { name: 'Your answer' }),
      'I shipped in stages.'
    )
    await actor.click(screen.getByRole('button', { name: 'Review my answer' }))
    expect(await screen.findByText('Clear timeline')).toBeVisible()

    first.focus()
    await actor.keyboard('{ArrowRight} ')
    expect(
      within(picker).getByRole('button', { name: topics[1], pressed: true })
    ).toHaveFocus()
    expect(first).toHaveAttribute('aria-pressed', 'false')
    const answer = screen.getByRole('textbox', { name: 'Your answer' })
    expect(answer).toHaveValue('')
    await actor.type(answer, 'I checked error rates.')
    await actor.click(first)
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue(
      'I shipped in stages.'
    )
    expect(screen.getByText('Clear timeline')).toBeVisible()
    await actor.click(within(picker).getByRole('button', { name: topics[1] }))
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue(
      'I checked error rates.'
    )
    expect(post).toHaveBeenCalledTimes(2)
  })

  it('opens a saved debrief without losing the current draft or running the coach', async () => {
    useCareerStudioStore.getState().addReview(String(user.id), {
      id: 'review-platform',
      createdAt: '2026-11-30T12:00:00Z',
      company: 'Platform Engineering',
      stage: 'Final round',
      content: 'We discussed the incident timeline.',
      result: {
        empathy: 'Taking time to reflect is worthwhile.',
        reframe: 'The decision reflects several factors.',
        controllable: [],
        uncontrollable: [],
        nextActions: [],
        lesson: '',
      },
    })
    const post = vi.spyOn(api, 'post')
    const actor = userEvent.setup()
    renderStudio()
    screen.getByRole('tab', { name: 'Today' }).focus()
    await actor.keyboard('{ArrowRight>4/}{Enter}')
    expect(
      screen.getByRole('tab', { name: 'Debrief', selected: true })
    ).toHaveFocus()
    expect(
      screen.getByRole('tab', { name: 'Today', selected: false })
    ).toBeVisible()
    const draft = screen.getByRole('textbox', { name: 'What happened' })
    await actor.type(draft, 'Another interview just finished.')
    const history = screen.getByRole('region', { name: 'Past debriefs' })
    const entry = within(history).getByRole('button', {
      name: /Platform Engineering/,
    })
    entry.focus()
    await actor.keyboard('{Enter}')
    expect(entry).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(history).getByText('We discussed the incident timeline.')
    ).toBeVisible()
    expect(draft).toHaveValue('Another interview just finished.')
    expect(post).not.toHaveBeenCalled()
  })

  it('keeps a long application name readable when cancelling deletion', async () => {
    const company = 'Acme'.repeat(25)
    useCareerStudioStore.getState().saveApplication(String(user.id), {
      id: 'long-company',
      company,
      role: 'Backend',
      track: '',
      channel: '',
      status: 'applied',
      appliedOn: '2026-10-20',
      jd: '',
    })
    renderStudio()
    await userEvent.click(screen.getByRole('tab', { name: 'Applications' }))
    const deleteButton = screen.getByRole('button', {
      name: `Delete ${company}`,
    })
    await userEvent.click(deleteButton)

    const dialog = screen.getByRole('alertdialog', {
      name: 'Delete application',
    })
    expect(dialog).toHaveAccessibleDescription(
      `Delete ${company} - Backend? This cannot be undone.`
    )
    expect(dialog).toHaveClass('w-[calc(100%-2rem)]', 'wrap-anywhere')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' })
    )
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(
      screen.getByRole('button', { name: `Delete ${company}` })
    ).toBeVisible()
  })

  it('adds an application from the board form and rejects a missing company', async () => {
    renderStudio()
    await userEvent.click(screen.getByRole('tab', { name: 'Applications' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Add application' })
    )
    expect(await screen.findByText('Company is required')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Company'), 'Acme')
    await userEvent.type(screen.getByLabelText('Job title'), 'Backend intern')
    await userEvent.click(
      screen.getByRole('button', { name: 'Add application' })
    )

    const list = await screen.findByRole('list', { name: 'Applications' })
    expect(within(list).getByText('Acme')).toBeInTheDocument()
    const status = within(list).getByRole('combobox', {
      name: 'Status of Acme',
    })
    expect(status).toHaveTextContent('Applied')
    await userEvent.click(status)
    await userEvent.click(screen.getByRole('option', { name: 'Offer' }))
    expect(status).toHaveTextContent('Offer')
    expect(
      useCareerStudioStore.getState().workspaces[String(user.id)].applications
    ).toEqual([expect.objectContaining({ company: 'Acme', status: 'offer' })])
  })
})
