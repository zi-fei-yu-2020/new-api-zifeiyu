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
import type { QuotaDataItem } from '@/features/dashboard/types'

export const SECONDS_PER_HOUR = 3_600

export type ActivityHour = {
  start: number
  requests: number
  quota: number
}

export function summarizeHourlyActivity(rows: readonly QuotaDataItem[] = []) {
  const hours = new Map<number, ActivityHour>()
  let requests = 0
  let quota = 0

  for (const row of rows) {
    const rowRequests = Number(row.count) || 0
    const rowQuota = Number(row.quota) || 0
    requests += rowRequests
    quota += rowQuota

    // The server keys its hourly rollups by Unix time. Keep the total even
    // if an old record has no usable timestamp for an hourly selection.
    const timestamp = Number(row.created_at)
    if (!Number.isFinite(timestamp) || timestamp <= 0) continue
    const start = Math.floor(timestamp / SECONDS_PER_HOUR) * SECONDS_PER_HOUR
    const hour = hours.get(start) ?? { start, requests: 0, quota: 0 }
    hour.requests += rowRequests
    hour.quota += rowQuota
    hours.set(start, hour)
  }

  return {
    requests,
    quota,
    hours: [...hours.values()].sort((a, b) => a.start - b.start),
  }
}
