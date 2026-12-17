import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const styles = ['colors', 'layout', 'overview-map', 'speed', 'events-people', 'devices', 'footer', 'dark']
  .map((file) => readFileSync(new URL(`../src/styles/${file}.css`, import.meta.url), 'utf8'))
  .join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '')

function findDeclaration(selector: string, property: string): string | undefined {
  let value: string | undefined
  for (const match of styles.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!match[1].split(',').some((part) => part.trim() === selector)) continue
    for (const entry of match[2].split(';')) {
      const colon = entry.indexOf(':')
      if (colon !== -1 && entry.slice(0, colon).trim() === property) {
        value = entry.slice(colon + 1).trim()
      }
    }
  }
  return value
}

function declaration(selector: string, property: string): string {
  const value = findDeclaration(selector, property)
  if (!value) throw new Error(`Missing ${property} on ${selector}`)
  return value
}

function color(value: string): string {
  const variable = /^var\((--[\w-]+)\)$/.exec(value)
  return variable ? color(declaration(':root', variable[1])) : value
}

function channels(value: string): number[] {
  let hex = color(value)
  if (/^#[\da-f]{3}$/i.test(hex)) hex = `#${[...hex.slice(1)].map((digit) => digit + digit).join('')}`
  if (!/^#[\da-f]{6}$/i.test(hex)) throw new Error(`Expected an opaque hex color, got ${hex}`)
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
}

function luminance(channels: number[]): number {
  const linear = channels.map((channel) => {
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
}

function contrast(foreground: string, background: string, opacity = 1): number {
  const surface = channels(background)
  const blended = channels(foreground).map((channel, index) => channel * opacity + surface[index] * (1 - opacity))
  const a = luminance(blended)
  const b = luminance(surface)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

// Each pair identifies the rule supplying the text color and its painted surface.
const pairs: [string, string][] = [
  [':root', ':root'],
  ['.breadcrumb', ':root'],
  ['.breadcrumb strong', ':root'],
  ['.dashboard-page-menu', ':root'],
  ['.dashboard-tabs a', '.dashboard-tabs'],
  ['.dashboard-tabs a[aria-selected="true"]', '.network-options'],
  ['.eyebrow', ':root'],
  ['.intro p', ':root'],
  ['.section-heading p', ':root'],
  ['.discovery-status', ':root'],
  ['.discovery-button', '.discovery-button'],
  ['.router-toggle', ':root'],
  ['.device-footnote', ':root'],
  ['.events-footnotes', ':root'],
  ['.speed-note', ':root'],
  ['.speed-history-heading', ':root'],
  ['footer', ':root'],
  ['.network-options-heading', '.network-options'],
  ['.network-option', '.network-options'],
  ['.network-option-text small', '.network-options'],
  ['.network-option-text strong', '.network-options'],
  ['.scan-notice', '.scan-notice'],
  ['.scan-notice strong', '.scan-notice'],
  ['.card-label', '.summary-card'],
  ['.stat-number span', '.summary-card'],
  ['.stat-footer', '.summary-card'],
  ['.section-tag', '.section-tag'],
  ['.network-item strong', '.network-item'],
  ['.network-item small', '.network-item'],
  ['.map-device-group h3', '.network-card'],
  ['.map-caption', '.network-card'],
  ['.add-person-form label', ':root'],
  ['.person-avatar', '.person-avatar'],
  ['.person-card strong', '.person-card'],
  ['.person-card small', '.person-card'],
  ['.storage-notice', '.storage-notice'],
  ['.speed-metric h3', '.speed-metric'],
  ['.speed-value span', '.speed-metric'],
  ['.speed-note a', ':root'],
  ['.speed-average-label', '.speed-average-label'],
  ['.event-row time', '.events-panel'],
  ['.event-labels', '.events-panel'],
  ['.event-source', '.event-source'],
  ['.device-count', '.device-count'],
  ['.search-wrap input', '.search-wrap'],
  ['.search-wrap input::placeholder', '.search-wrap'],
  ['.filters label', '.device-panel'],
  ['.filters select', '.filters select'],
  ['.results-count', '.device-panel'],
  ['th', 'th'],
  ['td', '.device-panel'],
  ['.device-name strong', '.device-panel'],
  ['.device-name small', '.device-panel'],
  ['.ip-address', '.device-panel'],
  ['.person-select', '.person-select'],
  ['.device-badge', '.device-badge'],
  ['.status.online', '.status.online'],
  ['.status.offline', '.status.offline'],
  ['.empty-state', '.device-panel'],
]

describe('theme text contrast', () => {
  it('uses a notice surface darker than the dark page background', () => {
    expect(luminance(channels(declaration('.theme-dark .scan-notice', 'background'))))
      .toBeLessThan(luminance(channels(declaration('.theme-dark', 'background'))))
  })

  for (const theme of ['light', 'dark'] as const) {
    for (const [foreground, background] of pairs) {
      it(`${theme}: ${foreground} on ${background} meets 4.5:1`, () => {
        const themed = (selector: string) => selector === ':root' ? '.theme-dark' : `.theme-dark ${selector}`
        const get = (selector: string, property: string) => {
          return (theme === 'dark' && findDeclaration(themed(selector), property)) || declaration(selector, property)
        }
        expect(contrast(get(foreground, 'color'), get(background, 'background'))).toBeGreaterThanOrEqual(4.5)
      })
    }
  }
})

describe('speed chart contrast', () => {
  it('dims older measurements without hiding them', () => {
    const opacity = Number(declaration('.speed-bar-item:not(:first-child) .speed-bar', 'opacity'))
    expect(opacity).toBeGreaterThan(0)
    expect(opacity).toBeLessThan(1)
  })

  for (const theme of ['light', 'dark'] as const) {
    for (const selector of [
      '.speed-bar',
      '.speed-bars[data-metric="uploadMbps"] .speed-bar',
      '.speed-bars[data-metric="latencyMs"] .speed-bar',
    ]) {
      it(`${theme}: ${selector} meets 3:1 on the canvas`, () => {
        const foreground = declaration(theme === 'dark' ? `.theme-dark ${selector}` : selector, 'background')
        const background = declaration(theme === 'dark' ? '.theme-dark' : ':root', 'background')
        const opacity = Number(findDeclaration('.speed-bar-item:not(:first-child) .speed-bar', 'opacity') ?? 1)
        expect(contrast(foreground, background, opacity)).toBeGreaterThanOrEqual(3)
      })
    }
  }
})
