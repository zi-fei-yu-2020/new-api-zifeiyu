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
import { MessageSquareText } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

import { createInterview, reviewAnswer } from '../api'
import { useCareerWorkspace, type CareerModelState } from '../hooks/use-career'
import type { CareerTtsState } from '../hooks/use-career-tts'
import { useCoachAction } from '../hooks/use-coach-action'
import type { InterviewFeedback, InterviewQuestion } from '../types'
import { CoachRun, ListBlock } from './coach-run'
import { SpeakButton } from './speak-button'

type QuestionCardProps = {
  selected: boolean
  index: number
  question: InterviewQuestion
  role: string
  modelState: CareerModelState
  ttsState: CareerTtsState
}

function QuestionCard(props: QuestionCardProps) {
  const { t } = useTranslation()
  const action = useCoachAction(props.modelState)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null)
  const id = `career-answer-${props.index}`
  return (
    <li
      id={`career-question-${props.index}`}
      hidden={!props.selected}
      className='career-question-card grid gap-3 rounded-xl p-3 sm:p-4'
    >
      <div className='flex min-w-0 items-start justify-between gap-2'>
        <h3 className='min-w-0 text-base leading-snug font-semibold'>
          {props.index + 1}. {props.question.question}
        </h3>
        <SpeakButton
          tts={props.ttsState}
          id={`${id}-question`}
          text={props.question.question}
          label='Read question aloud'
        />
      </div>
      {(props.question.intent || props.question.tip) && (
        <p className='text-muted-foreground text-sm leading-relaxed'>
          {[props.question.intent, props.question.tip]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
      <Label htmlFor={id} className='sr-only'>
        {t('Your answer')}
      </Label>
      <Textarea
        id={id}
        className='min-h-28 resize-y text-base/relaxed md:text-base/relaxed'
        rows={4}
        placeholder={t('Answer as you would in the real interview')}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
      />
      <CoachRun
        action={action}
        label={t('Review my answer')}
        disabled={!answer.trim() || !props.modelState.target}
        onRun={() =>
          void action.run({
            screen: [answer],
            request: (target, signal) =>
              reviewAnswer(
                target,
                props.role,
                props.question.question,
                answer,
                signal
              ),
            onResult: setFeedback,
          })
        }
      />
      {feedback && (
        <div className='career-question-feedback grid gap-3 px-3 py-2.5 text-base/relaxed'>
          <p className='text-primary font-semibold tabular-nums'>
            {t('Score {{score}} / 10', { score: feedback.score })}
          </p>
          <ListBlock title={t('What worked')} items={feedback.strengths} />
          <ListBlock
            title={t('What to improve')}
            items={feedback.improvements}
          />
          {feedback.betterAnswer && (
            <div>
              <div className='flex items-center justify-between gap-2'>
                <h4 className='font-semibold'>{t('Improved answer')}</h4>
                <SpeakButton
                  tts={props.ttsState}
                  id={`${id}-better`}
                  text={feedback.betterAnswer}
                  label='Read improved answer'
                />
              </div>
              <p className='whitespace-pre-wrap'>{feedback.betterAnswer}</p>
            </div>
          )}
          {feedback.followUp && (
            <p>
              {t('Likely follow-up: {{question}}', {
                question: feedback.followUp,
              })}
            </p>
          )}
        </div>
      )}
    </li>
  )
}

type InterviewPanelProps = {
  modelState: CareerModelState
  ttsState: CareerTtsState
}

export function InterviewPanel(props: InterviewPanelProps) {
  const { t } = useTranslation()
  const { workspace } = useCareerWorkspace()
  const action = useCoachAction(props.modelState)
  const [role, setRole] = useState('')
  const [jd, setJd] = useState('')
  const [questions, setQuestions] = useState<InterviewQuestion[]>([])
  const [selectedQuestion, setSelectedQuestion] = useState('')
  const [session, setSession] = useState(0)

  return (
    <div className='grid gap-5'>
      <section
        className='career-work-sheet grid gap-3 p-3 sm:p-4'
        aria-labelledby='career-interview-title'
      >
        <h2
          id='career-interview-title'
          className='text-lg font-semibold tracking-tight'
        >
          {t('Mock interview')}
        </h2>
        <div className='grid min-w-0 gap-2'>
          <Label htmlFor='career-interview-role'>{t('Target role')}</Label>
          <Input
            id='career-interview-role'
            className='min-h-11 w-full'
            value={role}
            onChange={(event) => setRole(event.target.value)}
          />
        </div>
        <div className='grid min-w-0 gap-2'>
          <Label htmlFor='career-interview-jd'>
            {t('Job description (optional)')}
          </Label>
          <Textarea
            id='career-interview-jd'
            rows={3}
            value={jd}
            onChange={(event) => setJd(event.target.value)}
          />
        </div>
        <CoachRun
          action={action}
          label={t('Start a mock interview')}
          disabled={!role.trim() || !props.modelState.target}
          onRun={() =>
            void action.run({
              screen: [role, jd],
              request: (target, signal) =>
                createInterview(
                  target,
                  role,
                  jd,
                  workspace.profile.resume,
                  signal
                ),
              onResult: (next) => {
                setQuestions(next)
                setSelectedQuestion(next[0].question)
                setSession((value) => value + 1)
              },
            })
          }
        />
      </section>
      {questions.length > 0 && (
        <section
          className='grid gap-2.5'
          aria-labelledby='career-interview-questions'
        >
          <h2
            id='career-interview-questions'
            className='text-base font-semibold'
          >
            {t('Interview questions')}
          </h2>
          {questions.length > 1 && (
            <ToggleGroup
              aria-labelledby='career-interview-questions'
              value={[selectedQuestion]}
              spacing={1}
              onValueChange={(values) => {
                const next = values[0]
                if (!next || next === selectedQuestion) return
                props.ttsState.stop()
                setSelectedQuestion(next)
              }}
              className='career-question-picker'
            >
              {questions.map((question, index) => (
                <ToggleGroupItem
                  key={question.question}
                  value={question.question}
                  aria-controls={`career-question-${index}`}
                  className='h-auto min-h-11 min-w-0 justify-start gap-1.5 px-2 py-1.5 text-start text-xs whitespace-normal'
                >
                  <MessageSquareText aria-hidden='true' />
                  <span
                    className='line-clamp-2 wrap-anywhere'
                    title={question.question}
                  >
                    {question.question}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          <ol>
            {questions.map((question, index) => (
              <QuestionCard
                key={`${session}-${question.question}`}
                selected={question.question === selectedQuestion}
                index={index}
                question={question}
                role={role}
                modelState={props.modelState}
                ttsState={props.ttsState}
              />
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
