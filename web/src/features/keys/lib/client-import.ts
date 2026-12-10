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
export type CCSwitchApp = 'claude' | 'codex' | 'gemini'

/** The configured server may be a gateway root or an OpenAI-compatible base. */
export function getImportBaseURL(address: string): URL | null {
  let url: URL
  try {
    url = new URL(address)
  } catch {
    return null
  }
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.href.includes('?') ||
    url.href.includes('#')
  ) {
    return null
  }

  url.pathname = url.pathname
    .replace(/\/+$/, '')
    .replace(/\/(?:v1|v1beta)$/, '')
  return url
}

// Magpie accepts HTTP only on loopback or a private network (provider.ParseImport).
export function isMagpieEndpointAllowed(url: URL): boolean {
  if (url.protocol === 'https:') return true
  const host = url.hostname
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host === '[::1]' ||
    /^\[f[cd][0-9a-f]{2}:/.test(host)
  ) {
    return true
  }

  let octets = host.split('.').map(Number)
  const mapped = /^\[::ffff:([0-9a-f]+):([0-9a-f]+)\]$/.exec(host)
  if (mapped) {
    const high = Number.parseInt(mapped[1], 16)
    const low = Number.parseInt(mapped[2], 16)
    octets = [high >>> 8, high & 255, low >>> 8, low & 255]
  }
  if (octets.length !== 4 || !octets.every(Number.isInteger)) return false
  const [first, second] = octets
  return (
    first === 127 ||
    first === 10 ||
    (first === 192 && second === 168) ||
    (first === 172 && second >= 16 && second <= 31)
  )
}

export function buildCCSwitchURL(
  base: URL,
  app: CCSwitchApp,
  name: string,
  models: Record<string, string>,
  key: string
): string {
  const root = base.href.replace(/\/$/, '')
  const params = new URLSearchParams({
    resource: 'provider',
    app,
    name,
    endpoint: app === 'codex' ? `${root}/v1` : root,
    apiKey: key,
    homepage: root,
    enabled: 'true',
  })
  for (const [field, value] of Object.entries(models)) {
    if (value) params.set(field, value)
  }
  return `ccswitch://v1/import?${params.toString()}`
}

export function buildMagpieURL(
  base: URL,
  name: string,
  tokenId: number,
  key: string
): string {
  const root = base.href.replace(/\/$/, '')
  // A key keeps its provider identity across renames, including non-Latin display names.
  const id = `new-api-${base.host}${base.pathname}-${tokenId}`
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
  const params = new URLSearchParams({
    id,
    name,
    chat: `${root}/v1`,
    responses: `${root}/v1`,
    anthropic: root,
    gemini: `${root}/v1beta`,
    key,
  })
  return `magpie://import?${params.toString()}`
}
