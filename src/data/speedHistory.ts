export type SpeedSample = {
  id: string
  measuredAt: string
  downloadMbps: number
  uploadMbps: number
  latencyMs?: number
}

export type SpeedMetric = 'downloadMbps' | 'uploadMbps' | 'latencyMs'

export type SpeedHistory = {
  samples: SpeedSample[]
  nextCheckAt: number
  nextManualCheckAt: number
  pending: boolean
  lastError: string | null
}

export const speedIntervalMs = 60 * 60 * 1000
export const speedManualCooldownMs = 15 * 60 * 1000
export const speedHistoryLimit = 100
const storageKey = 'homefield-speed-history'
const legacyAssignmentKey = 'homefield-legacy-speed-history-assignment'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && !Number.isNaN(new Date(value).getTime())
}

function isSample(value: unknown): value is SpeedSample {
  return isRecord(value) && typeof value.id === 'string' && value.id.length > 0 &&
    typeof value.measuredAt === 'string' && Number.isFinite(Date.parse(value.measuredAt)) &&
    isPositive(value.downloadMbps) && isPositive(value.uploadMbps) &&
    (value.latencyMs === undefined ||
      typeof value.latencyMs === 'number' && Number.isFinite(value.latencyMs) && value.latencyMs >= 0)
}

type SpeedSchedule = { nextCheckAt: number; nextManualCheckAt: number }

function isSchedule(value: unknown): value is SpeedSchedule {
  return isRecord(value) && isTimestamp(value.nextCheckAt) && isTimestamp(value.nextManualCheckAt) &&
    value.nextManualCheckAt <= value.nextCheckAt
}

export function parseSpeedSchedule(value: unknown): SpeedSchedule {
  if (!isSchedule(value)) throw new Error('The local service returned an invalid speed test schedule.')
  return { nextCheckAt: value.nextCheckAt, nextManualCheckAt: value.nextManualCheckAt }
}

export function parseSpeedResult(value: unknown): { sample: SpeedSample } & SpeedSchedule {
  if (!isRecord(value) || !isSample(value.sample)) {
    throw new Error('The local service returned invalid speed results.')
  }
  const sample = value.sample
  const schedule = parseSpeedSchedule(value)
  if (schedule.nextManualCheckAt <= Date.parse(sample.measuredAt)) {
    throw new Error('The local service returned invalid speed results.')
  }
  return { sample, ...schedule }
}

export function emptySpeedHistory(): SpeedHistory {
  return { samples: [], nextCheckAt: 0, nextManualCheckAt: 0, pending: false, lastError: null }
}

export function loadSpeedHistory(networkKey?: string): SpeedHistory {
  const saved = localStorage.getItem(networkKey === undefined ? storageKey : `${storageKey}:${networkKey}`)
  if (saved === null) return emptySpeedHistory()
  const value: unknown = JSON.parse(saved)
  if (!isRecord(value)) throw new Error('Saved speed history has an invalid format.')
  const schedule = {
    nextCheckAt: value.nextCheckAt,
    nextManualCheckAt: value.nextManualCheckAt === undefined && isTimestamp(value.nextCheckAt)
      ? Math.max(0, value.nextCheckAt - speedIntervalMs + speedManualCooldownMs) : value.nextManualCheckAt,
  }
  if (!Array.isArray(value.samples) || value.samples.length > speedHistoryLimit ||
    !value.samples.every(isSample) || !isSchedule(schedule) ||
    typeof value.pending !== 'boolean' || !(value.lastError === null || typeof value.lastError === 'string') ||
    new Set(value.samples.map((sample) => sample.id)).size !== value.samples.length) {
    throw new Error('Saved speed history has an invalid format.')
  }
  return { samples: value.samples, ...schedule, pending: value.pending, lastError: value.lastError }
}

export function saveSpeedHistory(history: SpeedHistory, networkKey?: string) {
  localStorage.setItem(networkKey === undefined ? storageKey : `${storageKey}:${networkKey}`, JSON.stringify(history))
}

export function loadUnassignedSpeedHistory(): SpeedHistory | null {
  if (localStorage.getItem(storageKey) === null || localStorage.getItem(legacyAssignmentKey) !== null) return null
  const history = loadSpeedHistory()
  return history.samples.length > 0 ? history : null
}

export function assignLegacySpeedHistory(networkKey: string): void {
  const assigned = localStorage.getItem(legacyAssignmentKey)
  if (assigned !== null && assigned !== networkKey) throw new Error('Earlier speed history was already assigned to another network.')
  localStorage.setItem(legacyAssignmentKey, networkKey)
}

export function addSpeedSample(samples: SpeedSample[], sample: SpeedSample): SpeedSample[] {
  if (samples.some((previous) => previous.id === sample.id)) return samples
  return [...samples, sample].slice(-speedHistoryLimit)
}

export function averageSpeed(samples: readonly SpeedSample[], metric: SpeedMetric): number | null {
  let total = 0
  let count = 0
  for (const sample of samples) {
    const value = sample[metric]
    if (value !== undefined) {
      total += value
      count++
    }
  }
  return count === 0 ? null : total / count
}
