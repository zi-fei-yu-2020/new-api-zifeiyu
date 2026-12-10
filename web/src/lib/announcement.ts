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
export type AnnouncementIdentity = {
  id?: number | string
  publishDate?: string | Date
  content?: string
  extra?: string
  type?: string
  title?: string
  link?: string
}

function trimAnnouncementText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Keep the same ID and fingerprint formats for previously read items. */
export function getAnnouncementKey(
  item: Partial<Record<keyof AnnouncementIdentity, unknown>> | null | undefined
): string {
  if (!item) return ''

  if (item.id !== undefined && item.id !== null) {
    return `id:${item.id}`
  }

  const fingerprint = JSON.stringify({
    publishDate: item.publishDate || '',
    content: trimAnnouncementText(item.content),
    extra: trimAnnouncementText(item.extra),
    type: item.type || '',
    title: trimAnnouncementText(item.title),
    link: trimAnnouncementText(item.link),
  })
  let hash = 0
  for (let i = 0; i < fingerprint.length; i += 1) {
    hash = (Math.imul(hash, 31) + fingerprint.charCodeAt(i)) | 0
  }
  return `hash:${hash.toString(36)}`
}
