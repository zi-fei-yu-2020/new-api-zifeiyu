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
import { useEffect, useState } from 'react'

import { useThemeCustomization } from '@/context/theme-customization-provider'
import type { ThemeMode } from '@/lib/theme-mode'

/**
 * Lazy-load VChart's `ThemeManager` and apply the active appearance before
 * rendering charts.
 */
let themeManagerPromise: Promise<
  (typeof import('@visactor/vchart'))['ThemeManager']
> | null = null

export function useChartTheme() {
  const { mode } = useThemeCustomization()
  const [readyMode, setReadyMode] = useState<ThemeMode>()

  useEffect(() => {
    let cancelled = false
    const updateTheme = async () => {
      if (!themeManagerPromise) {
        themeManagerPromise = import('@visactor/vchart').then(
          (m) => m.ThemeManager
        )
      }
      const ThemeManager = await themeManagerPromise
      if (cancelled) return
      ThemeManager.setCurrentTheme(mode)
      setReadyMode(mode)
    }
    updateTheme()
    return () => {
      cancelled = true
    }
  }, [mode])

  return { mode, themeReady: readyMode === mode }
}
