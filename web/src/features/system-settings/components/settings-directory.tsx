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
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronDown, ListTree, Search, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { SYSTEM_SETTINGS_VIEW } from '@/components/layout/config/system-settings.config'
import {
  navigationLinkClassName,
  navigationMenuItemClassName,
} from '@/components/layout/lib/navigation-styles'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { cn } from '@/lib/utils'

export function SettingsDirectory() {
  const { t } = useTranslation()
  const pathname = useLocation({
    select: (location) => location.pathname.replace(/\/$/, ''),
  })
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const groups = SYSTEM_SETTINGS_VIEW.getNavGroups(t, {}).flatMap(
    (group) => group.items
  )
  const currentGroup = groups.find((group) =>
    group.items?.some((item) => item.url === pathname)
  )
  const title = t('System Settings')
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = groups.flatMap((group) => {
    const items = group.items?.filter((item) => {
      const text = [group.title, item.title, item.url].join(' ').toLowerCase()
      return terms.every((term) => text.includes(term))
    })
    return items?.length ? [{ ...group, items }] : []
  })

  function changeOpen(next: boolean) {
    setOpen(next)
    if (!next) setQuery('')
  }

  return (
    <Dialog
      title={title}
      titleRef={titleRef}
      initialFocus={(interaction) =>
        interaction === 'touch' ? titleRef.current : inputRef.current
      }
      open={open}
      onOpenChange={changeOpen}
      contentClassName='sm:max-w-lg'
      bodyClassName='space-y-3'
      trigger={
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='bg-card h-auto min-h-8 max-w-full gap-2 py-1.5 text-start wrap-anywhere whitespace-normal pointer-coarse:min-h-11'
        >
          <ListTree aria-hidden='true' />
          <span className='min-w-0'>{currentGroup?.title ?? title}</span>
          <ChevronDown aria-hidden='true' />
        </Button>
      }
    >
      <InputGroup className='sticky top-0 z-10'>
        <InputGroupAddon>
          <Search aria-hidden='true' />
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          aria-label={t('Search settings')}
          placeholder={t('Search settings')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query && (
          <InputGroupAddon align='inline-end'>
            <InputGroupButton
              size='icon-xs'
              aria-label={t('Clear search')}
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
            >
              <X aria-hidden='true' />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
      <nav aria-label={title}>
        {results.length === 0 && (
          <p role='status' className='text-muted-foreground px-2 py-5 text-sm'>
            {t('No results found')}
          </p>
        )}
        <Accordion
          key={terms.length ? 'filtered' : 'browse'}
          defaultValue={
            currentGroup?.items?.[0] ? [currentGroup.items[0].url] : []
          }
        >
          {results.map((group) => {
            const firstPage = group.items[0]
            const links = (
              <ul className='border-border grid gap-0.5 border-s ps-2'>
                {group.items.map((item) => (
                  <li key={item.url} className='min-w-0'>
                    <Link
                      to={item.url}
                      preload={false}
                      activeOptions={{ exact: true, includeSearch: false }}
                      className={cn(
                        navigationLinkClassName,
                        navigationMenuItemClassName,
                        'relative flex min-h-9 min-w-0 items-center px-2 py-1.5 wrap-anywhere'
                      )}
                      onClick={(event) => {
                        if (
                          event.button === 0 &&
                          !event.metaKey &&
                          !event.ctrlKey &&
                          !event.shiftKey &&
                          !event.altKey
                        ) {
                          changeOpen(false)
                        }
                      }}
                    >
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )
            if (terms.length) {
              return (
                <div key={firstPage.url} className='mb-3 last:mb-0'>
                  <h3 className='text-muted-foreground mb-1 text-xs font-medium'>
                    {group.title}
                  </h3>
                  {links}
                </div>
              )
            }
            return (
              <AccordionItem key={firstPage.url} value={firstPage.url}>
                <AccordionTrigger className='hover:bg-muted/50 aria-expanded:text-foreground items-center gap-2 px-2 text-start wrap-anywhere hover:no-underline'>
                  {group.icon && (
                    <group.icon
                      className='text-muted-foreground size-4 shrink-0'
                      aria-hidden='true'
                    />
                  )}
                  <span className='min-w-0 flex-1'>{group.title}</span>
                </AccordionTrigger>
                <AccordionContent className='px-2 pb-2 [&_a]:no-underline'>
                  {links}
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>
      </nav>
    </Dialog>
  )
}
