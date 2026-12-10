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
import { isHttpUrl } from './content-format'

export const CHANNEL_CONNECTION_INFO_TYPE = 'newapi_channel_conn'

const BASE_URL_LABEL = 'Base URL:'
const API_KEY_LABEL = 'API Key:'

export type ChannelConnectionInfo = {
  key: string
  url: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isPlainTextConnectionInfo(key: string, url: string): boolean {
  return (
    key.length > 0 &&
    key === key.trim() &&
    !/[\p{Cc}\u2028\u2029]/u.test(key) &&
    /^https?:\/\/[^/?#]/i.test(url) &&
    !/[\s\\\p{Cc}]/u.test(url) &&
    isHttpUrl(url)
  )
}

export function encodeChannelConnectionInfo(
  key: string,
  url: string
): string | null {
  if (!isPlainTextConnectionInfo(key, url)) return null
  return `${BASE_URL_LABEL} ${url}\n${API_KEY_LABEL} ${key}`
}

export function parseChannelConnectionInfo(
  text: string | null | undefined
): ChannelConnectionInfo | null {
  if (typeof text !== 'string') return null
  const content = text.trim()

  if (!content.startsWith('{')) {
    const lines = content.split(/\r\n?|\n/)
    if (lines.length !== 2) return null

    const urlLine = lines[0]
    const keyLine = lines[1].trimStart()
    if (
      !urlLine.startsWith(BASE_URL_LABEL) ||
      !keyLine.startsWith(API_KEY_LABEL)
    ) {
      return null
    }

    const url = urlLine.slice(BASE_URL_LABEL.length).trim()
    const key = keyLine.slice(API_KEY_LABEL.length).trim()
    if (!isPlainTextConnectionInfo(key, url)) return null
    return { key, url }
  }

  try {
    const parsed: unknown = JSON.parse(content)
    if (
      isRecord(parsed) &&
      parsed._type === CHANNEL_CONNECTION_INFO_TYPE &&
      typeof parsed.key === 'string' &&
      typeof parsed.url === 'string'
    ) {
      return { key: parsed.key, url: parsed.url }
    }
  } catch {
    /* not valid connection info JSON */
  }

  return null
}
