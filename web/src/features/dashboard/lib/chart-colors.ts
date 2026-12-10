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
type Rgb = readonly [number, number, number]

export const CHART_COLOR_TOKENS = [
  '--chart-1',
  '--chart-2',
  '--chart-3',
  '--chart-4',
  '--chart-5',
] as const

export type ChartTone = 'chart-1' | 'chart-2' | 'chart-3' | 'chart-4' | 'chart-5'

export const DASHBOARD_METRIC_TONES = {
  requests: 'chart-1',
  quota: 'chart-2',
  tokens: 'chart-3',
} as const

// Keep small values readable on both the card and the tinted table footer.
export const CHART_VALUE_CLASSES: Record<ChartTone, string> = {
  'chart-1':
    'text-[color:color-mix(in_oklab,var(--chart-1)_85%,var(--foreground))]',
  'chart-2':
    'text-[color:color-mix(in_oklab,var(--chart-2)_85%,var(--foreground))]',
  'chart-3':
    'text-[color:color-mix(in_oklab,var(--chart-3)_85%,var(--foreground))]',
  'chart-4':
    'text-[color:color-mix(in_oklab,var(--chart-4)_85%,var(--foreground))]',
  'chart-5':
    'text-[color:color-mix(in_oklab,var(--chart-5)_85%,var(--foreground))]',
}

// Match the default theme when CSS tokens are unavailable.
const DEFAULT_SWATCHES: readonly Rgb[] = [
  [37, 91, 208],
  [0, 118, 105],
  [120, 59, 194],
  [172, 75, 8],
  [180, 41, 114],
]

function readRgb(color: string | undefined): Rgb | undefined {
  const match = color?.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (match) return [Number(match[1]), Number(match[2]), Number(match[3])]
}

function luminance([red, green, blue]: Rgb) {
  const linear = (channel: number) => {
    const srgb = channel / 255
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue)
}

function mixWithInk(color: Rgb, ink: Rgb, weight: number): Rgb {
  return [
    Math.round(color[0] + (ink[0] - color[0]) * weight),
    Math.round(color[1] + (ink[1] - color[1]) * weight),
    Math.round(color[2] + (ink[2] - color[2]) * weight),
  ]
}

export function buildChartPalette(
  swatches: readonly (string | undefined)[],
  surface: string | undefined,
  foreground: string | undefined
): string[] {
  const surfaceLight = luminance(readRgb(surface) ?? [255, 255, 255])
  const ink = readRgb(foreground) ?? [32, 42, 53]
  // Build additional shades from the contrast-adjusted colors. A pastel
  // preset can otherwise produce the same color at several shade levels.
  const readableSwatches = DEFAULT_SWATCHES.map((fallback, index) => {
    const color = readRgb(swatches[index]) ?? fallback
    for (let step = 0; step < 20; step += 1) {
      const mixed = mixWithInk(color, ink, step / 20)
      const markLight = luminance(mixed)
      const ratio =
        (Math.max(markLight, surfaceLight) + 0.05) /
        (Math.min(markLight, surfaceLight) + 0.05)
      if (ratio >= 3) return mixed
    }
    return ink
  })
  return [0, 0.28, 0.5].flatMap((shade) =>
    readableSwatches.map((swatch) => {
      const hex = mixWithInk(swatch, ink, shade)
        .map((channel) => channel.toString(16).padStart(2, '0'))
        .join('')
      return `#${hex}`
    })
  )
}

const FALLBACK_PALETTE = buildChartPalette([], undefined, undefined)

export function getDashboardChartColors(
  domainLength: number,
  palette: readonly string[] = FALLBACK_PALETTE
): string[] {
  const colors = palette.length ? palette : FALLBACK_PALETTE
  return Array.from(
    { length: Math.max(1, domainLength) },
    (_, i) => colors[i % colors.length]
  )
}
