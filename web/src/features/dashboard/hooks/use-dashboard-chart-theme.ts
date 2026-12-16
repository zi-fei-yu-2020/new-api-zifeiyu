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
import { useEffect, useMemo, useState } from 'react'

import { resolveThemeColor } from '@/lib/theme-color'
import { useChartTheme } from '@/lib/use-chart-theme'

import { buildChartPalette, CHART_COLOR_TOKENS } from '../lib/chart-colors'

function readChartColors() {
  const textColor = resolveThemeColor('--foreground')
  const mutedColor = resolveThemeColor('--muted-foreground')
  const cardColor = resolveThemeColor('--card')
  const borderColor = resolveThemeColor('--border')
  const bodyStyle = getComputedStyle(document.body)
  const palette = buildChartPalette(
    CHART_COLOR_TOKENS.map((token) =>
      bodyStyle.getPropertyValue(token).trim()
        ? resolveThemeColor(token)
        : undefined
    ),
    cardColor,
    textColor
  )
  return { textColor, mutedColor, cardColor, borderColor, palette }
}

export function useDashboardChartTheme(options?: {
  emphasizeAxisLabels?: boolean
}) {
  const { mode, themeReady } = useChartTheme()
  const emphasizeAxisLabels = options?.emphasizeAxisLabels
  const [colors, setColors] = useState<ReturnType<typeof readChartColors>>()
  const { textColor, mutedColor, cardColor, borderColor, palette } =
    colors ?? {}

  useEffect(() => {
    const update = () => setColors(readChartColors())
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-theme-preset'],
    })
    update()
    return () => observer.disconnect()
  }, [])

  const chartTheme = useMemo(() => {
    if (!cardColor || !textColor || !mutedColor || !borderColor || !palette) {
      return mode
    }

    return {
      type: mode,
      component: {
        axis: { grid: { style: { strokeOpacity: 0.6 } } },
        discreteLegend: {
          item: { label: { style: { fill: textColor } } },
        },
      },
      colorScheme: {
        default: {
          dataScheme: palette,
          palette: {
            backgroundColor: cardColor,
            popupBackgroundColor: cardColor,
            primaryFontColor: textColor,
            secondaryFontColor: mutedColor,
            tertiaryFontColor: mutedColor,
            disableFontColor: mutedColor,
            axisLabelFontColor: emphasizeAxisLabels ? textColor : mutedColor,
            axisGridColor: borderColor,
            axisDomainColor: borderColor,
            axisMarkerBackgroundColor: textColor,
            axisMarkerFontColor: cardColor,
            markLabelBackgroundColor: cardColor,
            markLineStrokeColor: mutedColor,
            hoverBackgroundColor: borderColor,
            borderColor,
            discreteLegendPagerTextColor: mutedColor,
            discreteLegendPagerHandlerColor: mutedColor,
          },
        },
      },
    }
  }, [
    borderColor,
    cardColor,
    emphasizeAxisLabels,
    mode,
    mutedColor,
    palette,
    textColor,
  ])

  return { chartTheme, palette, textColor, mutedColor, borderColor, themeReady }
}
