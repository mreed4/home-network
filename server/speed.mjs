import { execFile } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { devNull, platform } from 'node:os'

const downloadBytes = 2_000_000
const uploadBytes = 500_000
const intervalMs = 60 * 60 * 1000
const manualCooldownMs = 15 * 60 * 1000

export class SpeedTestError extends Error {
  constructor(message, status, nextCheckAt, nextManualCheckAt) {
    super(message)
    this.status = status
    this.nextCheckAt = nextCheckAt
    this.nextManualCheckAt = nextManualCheckAt
  }
}

function runCurl(args, input) {
  return new Promise((resolve, reject) => {
    const child = execFile(platform() === 'win32' ? 'curl.exe' : 'curl', args, {
      timeout: 35000, maxBuffer: 16384, windowsHide: true,
    }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(error.code === 'ENOENT'
          ? 'curl was not found. Install curl and restart the local service.'
          : `curl speed test failed: ${stderr.trim() || error.message}`))
        return
      }
      resolve(stdout)
    })
    child.stdin.on('error', reject)
    child.stdin.end(input)
  })
}

function readTransfer(output, expectedBytes) {
  const value = JSON.parse(output)
  if (!value || value.code !== 200 || value.bytes !== expectedBytes ||
    typeof value.speed !== 'number' || !Number.isFinite(value.speed) || value.speed <= 0) {
    throw new Error('The speed endpoint returned an incomplete or invalid transfer.')
  }
  return value
}

function readLatency({ connect, lookup }) {
  if (typeof connect !== 'number' || !Number.isFinite(connect) ||
    typeof lookup !== 'number' || !Number.isFinite(lookup) || lookup < 0 || connect < lookup) {
    throw new Error('The speed test returned invalid latency timing.')
  }
  return (connect - lookup) * 1000
}

export async function measureSpeed(execute = runCurl) {
  const common = [
    '--disable', '--silent', '--show-error', '--fail', '--proto', '=https',
    '--connect-timeout', '5', '--max-time', '30',
    '--header', 'Accept-Encoding: identity', '--header', 'Cache-Control: no-cache',
    '--output', devNull,
  ]
  const download = readTransfer(await execute([
    ...common, '--max-filesize', String(downloadBytes),
    '--write-out', '{"code":%{http_code},"bytes":%{size_download},"speed":%{speed_download},"connect":%{time_connect},"lookup":%{time_namelookup}}',
    `https://speed.cloudflare.com/__down?bytes=${downloadBytes}`,
  ]), downloadBytes)
  const latencyMs = readLatency(download)
  const upload = readTransfer(await execute([
    ...common, '--max-filesize', '4096',
    '--header', 'Content-Type: application/octet-stream', '--data-binary', '@-',
    '--write-out', '{"code":%{http_code},"bytes":%{size_upload},"speed":%{speed_upload}}',
    'https://speed.cloudflare.com/__up',
  ], randomBytes(uploadBytes)), uploadBytes)
  return {
    id: randomUUID(), measuredAt: new Date().toISOString(),
    downloadMbps: download.speed * 8 / 1_000_000,
    uploadMbps: upload.speed * 8 / 1_000_000,
    latencyMs,
  }
}

export function createSpeedChecker(measure = measureSpeed, now = Date.now) {
  let pending = null
  let cached = null
  let previousError = null
  let nextCheckAt = 0
  let nextManualCheckAt = 0
  return async ({ manual = false } = {}) => {
    if (pending) return pending
    const startedAt = now()
    if (manual && startedAt < nextManualCheckAt) {
      throw new SpeedTestError('Speed tests are limited to once every 15 minutes. Please wait for the cooldown to finish.', 429, nextCheckAt, nextManualCheckAt)
    }
    if (!manual && startedAt < nextCheckAt) {
      if (previousError) throw previousError
      return cached
    }
    nextCheckAt = startedAt + intervalMs
    nextManualCheckAt = startedAt + manualCooldownMs
    previousError = null
    pending = Promise.resolve().then(measure).then((sample) => {
      cached = { sample, nextCheckAt, nextManualCheckAt }
      return cached
    }).catch((error) => {
      previousError = new SpeedTestError(error instanceof Error ? error.message : 'Internet speed test failed.', 500, nextCheckAt, nextManualCheckAt)
      throw previousError
    }).finally(() => { pending = null })
    return pending
  }
}
