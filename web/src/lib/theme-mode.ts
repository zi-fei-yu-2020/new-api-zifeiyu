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
import { readThemePreference, THEME_STORAGE_KEYS } from './theme-storage'

export type ThemeMode = 'light' | 'dark'

const themeModes = new Set<ThemeMode>(['light', 'dark'])

export function readThemeMode(): ThemeMode {
  return readThemePreference(THEME_STORAGE_KEYS.mode, themeModes, 'light')
}

export function applyThemeMode(mode: ThemeMode): void {
  const root = document.documentElement
  root.classList.toggle('light', mode === 'light')
  root.classList.toggle('dark', mode === 'dark')
  root.style.colorScheme = mode
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', mode === 'dark' ? '#15181d' : '#f7f8fa')
}
