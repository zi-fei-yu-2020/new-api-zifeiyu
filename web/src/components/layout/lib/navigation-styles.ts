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
export const navigationLinkClassName =
  'text-muted-foreground focus-visible:outline-ring rounded-md font-medium transition-colors not-aria-[current=page]:hover:bg-muted not-aria-[current=page]:hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 motion-reduce:transition-none aria-[current=page]:font-semibold'

export const navigationMenuItemClassName = [
  'focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid',
  'aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground aria-[current=page]:font-semibold aria-[current=page]:focus:bg-sidebar-accent aria-[current=page]:focus:text-sidebar-accent-foreground',
  'aria-[current=page]:before:pointer-events-none aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2 aria-[current=page]:before:start-0.5 aria-[current=page]:before:w-0.5 aria-[current=page]:before:rounded-full aria-[current=page]:before:bg-current',
].join(' ')
