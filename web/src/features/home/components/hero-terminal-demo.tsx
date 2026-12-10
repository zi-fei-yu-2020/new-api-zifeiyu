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
import { Terminal } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { StatusBadge } from '@/components/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface ApiDemoConfig {
  id: string
  label: string
  method: 'POST' | 'GET'
  endpoint: string
  headers: string[]
  request: string[]
  response: string[]
  tokens: number
}

const API_DEMOS: ApiDemoConfig[] = [
  {
    id: 'gpt-chat',
    label: 'Chat',
    method: 'POST',
    endpoint: '/v1/chat/completions',
    headers: ['"Authorization: Bearer $API_KEY"'],
    request: [
      '"model": "your-model",',
      '"messages": [',
      '  { "role": "user", "content": "..." }',
      ']',
    ],
    response: [
      '{',
      '  "choices": [{ "message": {',
      '    "role": "assistant", "content": <text>',
      '  } }],',
      '  "usage": { "total_tokens": <tokens> }',
      '}',
    ],
    tokens: 27,
  },
  {
    id: 'responses',
    label: 'Responses',
    method: 'POST',
    endpoint: '/v1/responses',
    headers: ['"Authorization: Bearer $API_KEY"'],
    request: ['"model": "your-model",', '"input": "..."'],
    response: [
      '{',
      '  "output": [{ "type": "message", "role": "assistant",',
      '    "content": [{ "type": "output_text", "text": <text> }]',
      '  }],',
      '  "usage": { "total_tokens": <tokens> }',
      '}',
    ],
    tokens: 31,
  },
  {
    id: 'claude',
    label: 'Claude',
    method: 'POST',
    endpoint: '/v1/messages',
    headers: ['"x-api-key: $API_KEY"', '"anthropic-version: 2023-06-01"'],
    request: [
      '"model": "your-model",',
      '"max_tokens": 1024,',
      '"messages": [',
      '  { "role": "user", "content": "..." }',
      ']',
    ],
    response: [
      '{',
      '  "content": [{ "type": "text", "text": <text> }],',
      '  "usage": { "input_tokens": <in>, "output_tokens": <out> }',
      '}',
    ],
    tokens: 29,
  },
  {
    id: 'gemini',
    label: 'Gemini',
    method: 'POST',
    endpoint: '/v1beta/models/{model}:generateContent',
    headers: ['"x-goog-api-key: $API_KEY"'],
    request: [
      '"contents": [',
      '  { "role": "user",',
      '    "parts": [{ "text": "..." }] }',
      ']',
    ],
    response: [
      '{',
      '  "candidates": [{ "content": {',
      '    "role": "model", "parts": [{ "text": <text> }]',
      '  } }],',
      '  "usageMetadata": { "totalTokenCount": <tokens> }',
      '}',
    ],
    tokens: 25,
  },
]

interface HeroTerminalDemoProps {
  heading: string
  className?: string
}

export function HeroTerminalDemo(props: HeroTerminalDemoProps) {
  const { t } = useTranslation()
  const [activeIndex, setActiveIndex] = useState(0)
  const demo = API_DEMOS[activeIndex]

  return (
    <Card
      role='region'
      aria-label={props.heading}
      className={cn(
        'home-terminal @container/terminal min-w-0 gap-0 py-0',
        props.className
      )}
    >
      <div className='border-border bg-muted/60 flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 border-b px-3 py-2 sm:px-6'>
        <h2 className='flex min-w-0 items-center gap-2 text-sm font-semibold'>
          <Terminal className='size-4 shrink-0 opacity-80' aria-hidden='true' />
          {props.heading}
        </h2>
        <div className='flex w-full min-w-0 flex-wrap gap-1 @min-[34rem]/terminal:w-auto'>
          {API_DEMOS.map((item, index) => {
            const isActive = index === activeIndex
            return (
              <Button
                key={item.id}
                type='button'
                variant={isActive ? 'outline' : 'ghost'}
                aria-pressed={isActive}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  'h-auto min-h-9 min-w-0 px-1.5 py-1.5 text-xs wrap-anywhere whitespace-normal sm:px-3',
                  isActive ? 'border-primary' : 'text-muted-foreground'
                )}
              >
                {item.label}
              </Button>
            )
          })}
        </div>
      </div>

      <div className='border-border grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b px-4 py-3 sm:gap-3 sm:px-6'>
        <Badge variant='outline' className='font-mono'>
          {demo.method}
        </Badge>
        <code className='min-w-0 font-mono text-xs leading-snug font-medium wrap-anywhere'>
          {demo.endpoint}
        </code>
        <CopyButton
          value={demo.endpoint}
          tooltip={t('Copy endpoint path')}
          className='text-muted-foreground'
        />
      </div>

      <div className='grid grid-cols-1 text-xs leading-5 @min-[42rem]/terminal:min-h-[16rem] @min-[42rem]/terminal:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] @min-[42rem]/terminal:text-[0.8125rem] @min-[42rem]/terminal:leading-6'>
        <RequestBlock demo={demo} />
        <ResponseBlock demo={demo} />
      </div>
    </Card>
  )
}

function RequestBlock({ demo }: { demo: ApiDemoConfig }) {
  const { t } = useTranslation()
  return (
    <div className='min-w-0 px-4 py-4 sm:px-6 sm:py-5'>
      <SectionLabel>{t('Request')}</SectionLabel>
      <div className='mt-3 font-mono'>
        <CodeLine>
          <Command>curl</Command> <Flag>-X</Flag> <Flag>POST</Flag>{' '}
          <StringText>
            &quot;$BASE_URL{demo.endpoint.replace('{model}', '$MODEL')}&quot;
          </StringText>{' '}
          <Muted>{'\\'}</Muted>
        </CodeLine>
        {['"Content-Type: application/json"', ...demo.headers].map((header) => (
          <CodeLine key={header} indent={2}>
            <Flag>-H</Flag> <StringText>{header}</StringText>{' '}
            <Muted>{'\\'}</Muted>
          </CodeLine>
        ))}
        <CodeLine indent={2}>
          <Flag>-d</Flag> <StringText>&apos;{'{'}</StringText>
        </CodeLine>
        {demo.request.map((line, i) => (
          // Static code lines can repeat and never reorder independently.
          // eslint-disable-next-line react/no-array-index-key
          <CodeLine key={i} indent={4}>
            {renderJsonLine(line)}
          </CodeLine>
        ))}
        <CodeLine indent={2}>
          <StringText>{'}'}&apos;</StringText>
        </CodeLine>
      </div>
    </div>
  )
}

function ResponseBlock({ demo }: { demo: ApiDemoConfig }) {
  const { t } = useTranslation()

  return (
    <div className='border-border bg-muted/40 min-w-0 border-t px-4 py-4 sm:px-6 sm:py-5 @min-[42rem]/terminal:border-s @min-[42rem]/terminal:border-t-0'>
      <div className='flex items-center justify-between gap-3'>
        <SectionLabel>{t('Response')}</SectionLabel>
        <StatusBadge
          variant='success'
          showDot
          copyable={false}
          className='tabular-nums'
        >
          200 OK
        </StatusBadge>
      </div>
      <div className='mt-3 font-mono'>
        {demo.response.map((line, i) => (
          // Static code lines can repeat and never reorder independently.
          // eslint-disable-next-line react/no-array-index-key
          <CodeLine key={i}>{renderResponseLine(line, demo)}</CodeLine>
        ))}
      </div>
    </div>
  )
}

function SectionLabel(props: { children: ReactNode }) {
  return (
    <h3 className='text-muted-foreground text-xs font-semibold'>
      {props.children}
    </h3>
  )
}

const STRING_RE = /"[^"]*"/g
const PLACEHOLDER_RE = /<[a-z]+>/gi

function renderJsonLine(line: string): ReactNode {
  if (!line.trim()) return <Muted> </Muted>
  return tokenize(line)
}

function renderResponseLine(line: string, demo: ApiDemoConfig): ReactNode {
  if (!line.trim()) return <Muted> </Muted>

  const segments: ReactNode[] = []
  let cursor = 0
  const matches = [...line.matchAll(PLACEHOLDER_RE)]

  if (matches.length === 0) return tokenize(line)

  matches.forEach((match) => {
    const start = match.index ?? 0
    if (start > cursor) {
      segments.push(
        <span key={`pre-${start}`}>{tokenize(line.slice(cursor, start))}</span>
      )
    }
    const placeholder = match[0]
    if (placeholder === '<text>') {
      segments.push(
        <Accent key={`ph-${start}`}>{`"${truncateResponse(demo)}"`}</Accent>
      )
    } else if (placeholder === '<tokens>') {
      segments.push(<NumberText key={`ph-${start}`}>{demo.tokens}</NumberText>)
    } else if (placeholder === '<in>') {
      segments.push(
        <NumberText key={`ph-${start}`}>
          {Math.floor(demo.tokens * 0.4)}
        </NumberText>
      )
    } else if (placeholder === '<out>') {
      segments.push(
        <NumberText key={`ph-${start}`}>
          {Math.ceil(demo.tokens * 0.6)}
        </NumberText>
      )
    } else {
      segments.push(<Muted key={`ph-${start}`}>{placeholder}</Muted>)
    }
    cursor = start + placeholder.length
  })

  if (cursor < line.length) {
    segments.push(<span key='tail'>{tokenize(line.slice(cursor))}</span>)
  }

  return segments
}

function truncateResponse(demo: ApiDemoConfig): string {
  const map: Record<string, string> = {
    'gpt-chat': 'Chat request routed.',
    responses: 'Response workflow ready.',
    claude: 'Claude message routed.',
    gemini: 'Gemini request served.',
  }
  return map[demo.id] ?? '...'
}

function tokenize(input: string): ReactNode {
  // Split string into "..." string runs and the rest, then color keys/punct.
  const segments: ReactNode[] = []
  let cursor = 0
  const matches = [...input.matchAll(STRING_RE)]

  matches.forEach((match) => {
    const start = match.index ?? 0
    if (start > cursor) {
      segments.push(
        <Muted key={`m-${start}`}>{input.slice(cursor, start)}</Muted>
      )
    }
    const text = match[0]
    const after = input.slice(start + text.length).trimStart()
    const isKey = after.startsWith(':')
    if (isKey) {
      segments.push(<Key key={`k-${start}`}>{text}</Key>)
    } else {
      segments.push(<StringText key={`s-${start}`}>{text}</StringText>)
    }
    cursor = start + text.length
  })

  if (cursor < input.length) {
    segments.push(<Muted key='tail'>{input.slice(cursor)}</Muted>)
  }

  return segments
}

function CodeLine(props: { children: ReactNode; indent?: number }) {
  return (
    <div className='wrap-anywhere whitespace-pre-wrap'>
      {props.indent ? (
        <span
          aria-hidden
          className='inline-block'
          style={{ width: `${props.indent}ch` }}
        />
      ) : null}
      {props.children}
    </div>
  )
}

function Command(props: { children: ReactNode }) {
  return (
    <span className='home-terminal-code-accent font-semibold'>
      {props.children}
    </span>
  )
}

function Flag(props: { children: ReactNode }) {
  return (
    <span className='text-muted-foreground font-medium'>{props.children}</span>
  )
}

function Key(props: { children: ReactNode }) {
  return <span className='home-terminal-code-accent'>{props.children}</span>
}

function StringText(props: { children: ReactNode }) {
  return <span className='home-terminal-code-string'>{props.children}</span>
}

function NumberText(props: { children: ReactNode }) {
  return <span className='text-primary font-semibold'>{props.children}</span>
}

function Muted(props: { children: ReactNode }) {
  return <span className='text-muted-foreground'>{props.children}</span>
}

function Accent(props: { children: ReactNode }) {
  return (
    <span className='home-terminal-code-string font-semibold'>
      {props.children}
    </span>
  )
}
