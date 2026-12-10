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
import { Button } from '@/components/ui/button'

type AccountSection = {
  id: string
  title: string
}

type AccountSectionLinksProps = {
  label: string
  sections: readonly (AccountSection & { subsections?: AccountSection[] })[]
}

function AccountSectionButton(props: { section: AccountSection }) {
  return (
    <Button
      type='button'
      variant='ghost'
      className='h-auto min-h-11 w-full justify-start px-2.5 py-2 text-start wrap-anywhere whitespace-normal focus-visible:ring-inset'
      onClick={(event) => {
        const target =
          event.currentTarget.ownerDocument.querySelector<HTMLElement>(
            `[id="${props.section.id}"]`
          )
        target?.focus({ preventScroll: true })
        target?.scrollIntoView({ block: 'start' })
      }}
    >
      {props.section.title}
    </Button>
  )
}

export function AccountSectionLinks(props: AccountSectionLinksProps) {
  return (
    <nav
      aria-label={props.label}
      className='border-border bg-card min-w-0 rounded-xl border p-1.5 @4xl/account-page:sticky @4xl/account-page:top-0 @4xl/account-page:max-h-[calc(100dvh-var(--app-header-height)-2rem)] @4xl/account-page:overflow-y-auto'
    >
      <ul className='grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] items-start gap-1 @4xl/account-page:grid-cols-1'>
        {props.sections.map((section) => (
          <li key={section.id} className='min-w-0'>
            <AccountSectionButton section={section} />
            {!!section.subsections?.length && (
              <ul className='border-border ms-3 border-s ps-1.5'>
                {section.subsections.map((subsection) => (
                  <li key={subsection.id}>
                    <AccountSectionButton section={subsection} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}
