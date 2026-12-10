import { execFile } from 'node:child_process'
import { isIPv4 } from 'node:net'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export async function readNetworkName(system, current, execute = execFileAsync) {
  let command
  let args
  if (system === 'win32') {
    if (!isIPv4(current.address)) throw new Error('Invalid network interface address.')
    command = 'powershell.exe'
    args = ['-NoProfile', '-NonInteractive', '-Command',
      `$ErrorActionPreference = 'Stop'; [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $indices = @(Get-NetIPAddress -AddressFamily IPv4 -IPAddress '${current.address}' | Select-Object -ExpandProperty InterfaceIndex); @(Get-NetConnectionProfile | Where-Object { $_.InterfaceIndex -in $indices } | Select-Object -ExpandProperty Name) | ConvertTo-Json -Compress`,
    ]
  } else if (system === 'linux') {
    command = 'nmcli'
    args = ['--escape', 'no', '--get-values', 'GENERAL.CONNECTION', 'device', 'show', current.name]
  } else if (system === 'darwin') {
    command = 'networksetup'
    args = ['-getairportnetwork', current.name]
  } else {
    throw new Error('Network name detection is not supported on this operating system.')
  }
  const { stdout, stderr } = await execute(command, args, { timeout: system === 'win32' ? 15000 : 5000, windowsHide: true, encoding: 'utf8' })
  if (stderr.trim()) throw new Error(stderr.trim())
  let name
  if (system === 'win32') {
    const profiles = stdout.trim() ? JSON.parse(stdout.replace(/^\uFEFF/, '')) : null
    name = Array.isArray(profiles) ? profiles.length === 1 ? profiles[0] : null : profiles
  } else if (system === 'darwin') {
    name = stdout.match(/^Current Wi-Fi Network: (.+)\r?$/m)?.[1]
  } else {
    name = stdout.trim()
    if (name === '--') name = null
  }
  if (typeof name !== 'string' || !name.trim()) throw new Error('The operating system did not report a network name for the scanned interface.')
  name = name.trim()
  if (name.length > 128 || /[\x00-\x1f\x7f]/.test(name)) throw new Error('The operating system reported an invalid network name.')
  return name
}
