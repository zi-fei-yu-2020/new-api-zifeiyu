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
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

import { chatWithCoach } from '../api'
import { useCareerWorkspace, type CareerModelState } from '../hooks/use-career'
import type { CareerTtsState } from '../hooks/use-career-tts'
import { useCoachAction } from '../hooks/use-coach-action'
import type { ChatEntry } from '../types'
import { CoachRun } from './coach-run'
import { SpeakButton } from './speak-button'

type ChatPanelProps = {
  modelState: CareerModelState
  ttsState: CareerTtsState
}

// Conversations stay in memory only; venting should not be persisted by default.
export function ChatPanel(props: ChatPanelProps) {
  const { t } = useTranslation()
  const { workspace } = useCareerWorkspace()
  const action = useCoachAction(props.modelState)
  const [messages, setMessages] = useState<ChatEntry[]>([])
  const [draft, setDraft] = useState('')

  function send() {
    const content = draft.trim()
    if (!content || action.busy) return
    const history: ChatEntry[] = [
      ...messages,
      { id: crypto.randomUUID(), role: 'user', content },
    ]
    void action.run({
      screen: [content],
      request: (target, signal) =>
        chatWithCoach(
          target,
          workspace.profile,
          history.map((item) => ({ role: item.role, content: item.content })),
          signal
        ),
      onResult: (reply) => {
        setMessages([
          ...history,
          { id: crypto.randomUUID(), role: 'assistant', content: reply },
        ])
        setDraft('')
      },
    })
  }

  return (
    <div className='space-y-3'>
      <p className='text-muted-foreground text-sm/relaxed'>
        {t(
          'Resumes, interviews, choosing offers, further study or work, or just letting off steam. This chat is not saved.'
        )}
      </p>
      <div
        className='border-border bg-card text-card-foreground h-[50dvh] space-y-2 overflow-y-auto rounded-lg border p-3'
        role='log'
        aria-live='polite'
        aria-label={t('Conversation')}
      >
        {messages.length === 0 && (
          <p className='text-base/relaxed'>
            {t('Hi, I am your job-search buddy. How are you doing today?')}
          </p>
        )}
        {messages.map((message) =>
          message.role === 'user' ? (
            <p
              key={message.id}
              className='border-border bg-secondary/50 ml-auto max-w-[85%] rounded-xl border px-3 py-2 text-base/relaxed whitespace-pre-wrap'
            >
              {message.content}
            </p>
          ) : (
            <div
              key={message.id}
              className='bg-muted/60 flex max-w-[85%] items-start gap-1 rounded-xl px-3 py-2'
            >
              <p className='min-w-0 flex-1 text-base/relaxed whitespace-pre-wrap'>
                {message.content}
              </p>
              <SpeakButton
                tts={props.ttsState}
                id={`career-chat-${message.id}`}
                text={message.content}
              />
            </div>
          )
        )}
      </div>
      <Label htmlFor='career-chat-input' className='sr-only'>
        {t('Message')}
      </Label>
      <Textarea
        id='career-chat-input'
        className='text-base/relaxed md:text-base/relaxed'
        rows={2}
        value={draft}
        placeholder={t('Type a message (Ctrl+Enter to send)')}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault()
            send()
          }
        }}
      />
      <CoachRun
        action={action}
        label={t('Send')}
        disabled={!draft.trim() || !props.modelState.target}
        onRun={send}
      />
    </div>
  )
}
