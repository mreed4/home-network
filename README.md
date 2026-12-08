# Homefield

A Vite and React dashboard for visualizing a home network. It currently uses
fictional sample devices; it does not scan your network or connect to a router.
Use the network selector to switch between the Dummy network and the Actual
network view, which shows the same dashboard with no network data. No backend
or live network integration is implemented.
Search and status filters operate on the sample data in `src/data/devices.ts`.
The device list supports demo assignments to the sample people in `src/data/people.ts`;
assignments are saved in IndexedDB in the current browser.
Use the header toggle to switch between the default light theme and a blue-tinted
dark theme. The theme preference is saved in localStorage in the current browser.
Shared theme and network state are provided by the contexts in `src/contexts`;
device filtering and the network menu's open state remain local to their components.

## Getting started

```sh
pnpm install
pnpm run dev
```

Open the local URL printed by Vite. Run `pnpm run build` to type-check and create
a production build, or `pnpm run preview` to preview a built app.

Run focused tests with `pnpm test tests/path-to-test`.

To show real devices, a future integration will need to supply device data from
a local service or router API; the browser cannot reliably discover devices on
the local network by itself.
