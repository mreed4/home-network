import { minternetSources, minternetSpeeds } from './minternet'

export const internetProviders = [
  {
    id: 'xfinity',
    name: 'Xfinity',
    description: 'Xfinity Connect More example (2025, select markets): up to 400 Mbps down, 35 Mbps up.',
    downloadMbps: 400,
    uploadMbps: 35,
    sources: [{ label: 'CNET', url: 'https://www.cnet.com/home/internet/xfinity-to-increase-broadband-speeds-across-all-us-markets/' }],
  },
  {
    id: 'spectrum',
    name: 'Spectrum',
    description: 'Spectrum Internet 500 example (2025): up to 500 Mbps down, 20 Mbps up.',
    downloadMbps: 500,
    uploadMbps: 20,
    sources: [{ label: 'CNET', url: 'https://www.cnet.com/home/internet/spectrum-internet-review/' }],
  },
  {
    id: 'att',
    name: 'AT&T',
    description: 'AT&T Fiber 300 example (2025): up to 300 Mbps down and up.',
    downloadMbps: 300,
    uploadMbps: 300,
    sources: [{ label: 'CNET', url: 'https://www.cnet.com/home/internet/att-internet-review/' }],
  },
  {
    id: 'minternet',
    name: 'MINTernet',
    description: `MINTernet typical speeds: ${minternetSpeeds.downloadMbps.lower}-${minternetSpeeds.downloadMbps.upper} Mbps down, ${minternetSpeeds.uploadMbps.lower}-${minternetSpeeds.uploadMbps.upper} Mbps up. References use the upper ends, not guaranteed maximums.`,
    downloadMbps: minternetSpeeds.downloadMbps.upper,
    uploadMbps: minternetSpeeds.uploadMbps.upper,
    sources: [
      { label: 'Michael Saves', url: minternetSources.reported },
      { label: 'WhistleOut', url: minternetSources.corroborated },
    ],
  },
] as const

export type InternetProviderId = typeof internetProviders[number]['id']

export function isInternetProviderId(value: string): value is InternetProviderId {
  return internetProviders.some((provider) => provider.id === value)
}
