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
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'

export type SettingsOutlineEntry = { id: string; title: string }

export function SettingsSectionNavigation(props: {
  title: string
  entries: readonly SettingsOutlineEntry[]
}) {
  const { t } = useTranslation()
  const selectId = useId()
  const navRef = useRef<HTMLElement>(null)
  const linksRef = useRef<HTMLDivElement>(null)
  const jumpOffset = useRef<number | null>(null)
  const [currentId, setCurrentId] = useState('')
  const activeId = props.entries.some((entry) => entry.id === currentId)
    ? currentId
    : props.entries[0].id
  const ids = props.entries.map((entry) => entry.id).join(' ')

  useEffect(() => {
    const nav = navRef.current
    const pane = nav?.closest<HTMLElement>('[data-slot="section-page-content"]')
    if (!nav || !pane) return
    const sections = ids.split(' ')
    let frame = 0

    const update = () => {
      frame = 0
      // A short final section may never reach the top. Keep an explicit jump
      // selected until the user scrolls away from its landing position.
      if (
        jumpOffset.current !== null &&
        Math.abs(jumpOffset.current - pane.scrollTop) < 1
      ) {
        return
      }
      jumpOffset.current = null
      const bottom =
        pane.scrollTop > 0 &&
        pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 1
      const marker = nav.getBoundingClientRect().bottom + 12
      let active = sections[0]
      for (const id of sections) {
        const heading = nav.parentElement?.querySelector<HTMLElement>(
          `[id="${id}"]`
        )
        if (
          heading?.getClientRects().length &&
          (bottom || heading.getBoundingClientRect().top <= marker)
        ) {
          active = id
        }
      }
      setCurrentId(active)
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const section = nav.parentElement
    const measure = () => {
      section?.style.setProperty(
        '--settings-outline-height',
        `${nav.offsetHeight}px`
      )
      schedule()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(nav)
    observer.observe(pane)
    if (section) observer.observe(section)
    measure()
    pane.addEventListener('scroll', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      section?.style.removeProperty('--settings-outline-height')
      pane.removeEventListener('scroll', schedule)
    }
  }, [ids])

  useEffect(() => {
    const bar = linksRef.current
    const button = bar?.querySelector<HTMLElement>('[aria-current="location"]')
    if (!bar || !button || bar.scrollWidth <= bar.clientWidth) return
    const bounds = bar.getBoundingClientRect()
    const rect = button.getBoundingClientRect()
    if (rect.left < bounds.left) bar.scrollLeft += rect.left - bounds.left
    else if (rect.right > bounds.right) {
      bar.scrollLeft += rect.right - bounds.right
    }
  }, [activeId])

  function jumpTo(id: string) {
    const heading = navRef.current?.parentElement?.querySelector<HTMLElement>(
      `[id="${id}"]`
    )
    if (!heading) return
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ block: 'start' })
    jumpOffset.current =
      navRef.current?.closest<HTMLElement>('[data-slot="section-page-content"]')
        ?.scrollTop ?? null
    setCurrentId(id)
  }

  return (
    <nav
      ref={navRef}
      aria-label={props.title}
      className='border-border bg-card sticky top-0 z-10 min-w-0 border-b'
    >
      <div
        ref={linksRef}
        className='hidden min-w-0 items-center gap-1 overflow-x-auto py-1 @xl/settings:flex'
      >
        {props.entries.map((entry) => (
          <Button
            type='button'
            key={entry.id}
            size='sm'
            variant='ghost'
            aria-controls={entry.id}
            aria-current={entry.id === activeId ? 'location' : undefined}
            className='text-muted-foreground aria-[current=location]:bg-secondary aria-[current=location]:text-secondary-foreground h-auto min-h-9 shrink-0 px-3 py-1.5 focus-visible:ring-inset aria-[current=location]:font-semibold pointer-coarse:min-h-11'
            onClick={() => jumpTo(entry.id)}
          >
            {entry.title}
          </Button>
        ))}
      </div>
      <div className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 py-1.5 @xl/settings:hidden'>
        <Label
          htmlFor={selectId}
          className='text-muted-foreground min-w-0 text-xs wrap-anywhere'
        >
          {t('On this page')}
        </Label>
        <NativeSelect
          id={selectId}
          aria-controls={activeId}
          value={activeId}
          onChange={(event) => jumpTo(event.target.value)}
          className='ms-auto max-w-full min-w-0 flex-[1_1_10rem] [&_select]:w-full [&_select]:min-w-0 [&_select]:font-medium pointer-coarse:[&_select]:h-11'
        >
          {props.entries.map((entry) => (
            <NativeSelectOption key={entry.id} value={entry.id}>
              {entry.title}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </nav>
  )
}
