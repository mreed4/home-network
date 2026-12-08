# Homefield

A Vite and React dashboard for visualizing a home network. Use the network
selector to switch between the fictional Dummy network and the Actual network.
The local discovery service scans only when requested; it does not connect to a
router API. Search and status filters apply to the selected network.
The dummy device list supports assignments to the sample people in
`src/data/people.ts`; assignments are saved in IndexedDB in the current browser.
Use the header toggle to switch between the default light theme and a blue-tinted
dark theme. The theme preference is saved in localStorage in the current browser.
Shared theme and network state are provided by the contexts in `src/contexts`;
device filtering and the network menu's open state remain local to their components.

## Getting started

```sh
pnpm install
pnpm run server
```

In another terminal:

```sh
pnpm run dev
```

Open `http://localhost:5173`, select Actual network, and use **Detect devices**.
The service listens only on `127.0.0.1:4319`; Vite proxies discovery requests
to it. The discovery integration is available through the development server,
not `pnpm run preview`.

The scanner uses the current default IPv4 route, probes up to 254 usable
addresses, and reads the local neighbor table. Windows and macOS require `ping`
and `arp`; Linux requires `ping` and `ip` (iproute2). Firewalls, client isolation,
sleeping devices, and unavailable neighbor entries can make results incomplete.
Replied means a device responded during the last scan; Unknown means it appeared
in the neighbor table but did not reply. Devices absent from a later scan of the
same detected network are retained as Not seen, not assumed offline.
Device names, categories, and connection types cannot be reliably determined by
this method. Saved results are stored in IndexedDB and can be stale or belong to
a previously scanned network; scan again to check the current network.
Network identity is based on the interface and IPv4 range, so distinct networks
using the same interface and range may be indistinguishable.

Run focused tests with `pnpm test tests/path-to-test`.
