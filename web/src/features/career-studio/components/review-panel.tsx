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
import { History } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useCareerStudioStore } from '@/stores/career-studio-store'

import { debriefRejection } from '../api'
import { useCareerWorkspace, type CareerModelState } from '../hooks/use-career'
import type { CareerTtsState } from '../hooks/use-career-tts'
import { useCoachAction } from '../hooks/use-coach-action'
import type { ReviewResult } from '../types'
import { CoachRun, ListBlock } from './coach-run'
import { SpeakButton } from './speak-button'

type ReviewViewProps = {
  id: string
  result: ReviewResult
  ttsState: CareerTtsState
}

function ReviewView(props: ReviewViewProps) {
  const { t } = useTranslation()
  const spoken = [props.result.empathy, props.result.reframe]
    .filter(Boolean)
    .join('\n')
  return (
    <div className='grid gap-3 text-sm leading-relaxed wrap-anywhere'>
      <div className='flex items-start justify-between gap-2'>
        <p className='min-w-0'>{props.result.empathy}</p>
        <SpeakButton tts={props.ttsState} id={props.id} text={spoken} />
      </div>
      <p>
        <span className='font-semibold'>{t('A fairer way to say it:')}</span>{' '}
        {props.result.reframe}
      </p>
      <ListBlock
        title={t('Within your control')}
        items={props.result.controllable}
      />
      <ListBlock
        title={t('Outside your control')}
        items={props.result.uncontrollable}
      />
      <ListBlock title={t('Next steps')} items={props.result.nextActions} />
      {props.result.lesson && (
        <p className='text-muted-foreground'>{props.result.lesson}</p>
      )}
    </div>
  )
}

type ReviewPanelProps = {
  modelState: CareerModelState
  ttsState: CareerTtsState
  company: string
  onCompanyChange: (company: string) => void
}

export function ReviewPanel(props: ReviewPanelProps) {
  const { t } = useTranslation()
  const { userId, workspace } = useCareerWorkspace()
  const addReview = useCareerStudioStore((state) => state.addReview)
  const action = useCoachAction(props.modelState)
  const [stage, setStage] = useState('')
  const [content, setContent] = useState('')
  const [result, setResult] = useState<ReviewResult | null>(null)

  return (
    <div className='@container/review'>
      <div className='career-review-layout'>
        <div className='grid min-w-0 content-start gap-3'>
          <section
            className='career-work-sheet @container/review-editor grid gap-3 p-3 sm:p-4'
            aria-labelledby='career-review-title'
          >
            <h2
              id='career-review-title'
              className='text-lg font-semibold tracking-tight'
            >
              {t('Debrief')}
            </h2>
            <p className='text-muted-foreground text-sm'>
              {t(
                'Feeling bad is normal. Five minutes of writing turns "I am not good enough" into things you can change.'
              )}
            </p>
            <div className='grid gap-3 @sm/review-editor:grid-cols-2'>
              <div className='grid min-w-0 gap-2'>
                <Label htmlFor='career-review-company'>
                  {t('Company and role')}
                </Label>
                <Input
                  id='career-review-company'
                  className='min-h-11 w-full'
                  value={props.company}
                  onChange={(event) =>
                    props.onCompanyChange(event.target.value)
                  }
                />
              </div>
              <div className='grid min-w-0 gap-2'>
                <Label htmlFor='career-review-stage'>{t('Stage')}</Label>
                <Input
                  id='career-review-stage'
                  className='min-h-11 w-full'
                  placeholder={t('Resume screen, online test, first round...')}
                  value={stage}
                  onChange={(event) => setStage(event.target.value)}
                />
              </div>
            </div>
            <div className='grid min-w-0 gap-2'>
              <Label htmlFor='career-review-content'>
                {t('What happened')}
              </Label>
              <Textarea
                id='career-review-content'
                className='min-h-32 resize-y leading-relaxed'
                rows={6}
                placeholder={t(
                  'What were you asked, where did you get stuck, and how do you feel now?'
                )}
                value={content}
                onChange={(event) => setContent(event.target.value)}
              />
            </div>
            <CoachRun
              action={action}
              label={t('Debrief with me')}
              disabled={content.trim().length < 2 || !props.modelState.target}
              onRun={() =>
                void action.run({
                  screen: [props.company, stage, content],
                  request: (target, signal) =>
                    debriefRejection(
                      target,
                      props.company,
                      stage,
                      content,
                      signal
                    ),
                  onResult: (next) => {
                    setResult(next)
                    addReview(userId, {
                      id: crypto.randomUUID(),
                      createdAt: new Date().toISOString(),
                      stage,
                      company: props.company,
                      content,
                      result: next,
                    })
                  },
                })
              }
            />
          </section>
          {result && (
            <article
              className='career-work-sheet grid gap-3 p-3 sm:p-4'
              aria-labelledby='career-review-result-title'
            >
              <h2
                id='career-review-result-title'
                className='text-base font-semibold'
              >
                {t('Debrief result')}
              </h2>
              <ReviewView
                id='career-review-current'
                result={result}
                ttsState={props.ttsState}
              />
            </article>
          )}
        </div>
        {workspace.reviews.length > 0 && (
          <section
            className='career-review-history'
            aria-labelledby='career-review-history'
          >
            <h2
              id='career-review-history'
              className='flex items-center gap-2 text-base font-semibold'
            >
              <History size={16} className='shrink-0' aria-hidden='true' />
              {t('Past debriefs')}
            </h2>
            <Accordion multiple>
              {workspace.reviews.map((review) => (
                <AccordionItem key={review.id} value={review.id}>
                  <AccordionTrigger className='min-h-11 min-w-0 items-center gap-2 px-1 text-start'>
                    <span className='grid min-w-0 gap-0.5 wrap-anywhere'>
                      <time
                        dateTime={review.createdAt.slice(0, 10)}
                        className='text-muted-foreground text-xs tabular-nums'
                      >
                        {review.createdAt.slice(0, 10)}
                      </time>
                      {(review.company || review.stage) && (
                        <span>
                          {[review.company, review.stage]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      )}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className='px-1'>
                    <p className='text-muted-foreground text-sm leading-relaxed whitespace-pre-wrap'>
                      {review.content}
                    </p>
                    <ReviewView
                      id={`career-review-${review.id}`}
                      result={review.result}
                      ttsState={props.ttsState}
                    />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        )}
      </div>
    </div>
  )
}
