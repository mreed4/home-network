# Homefield

A Vite and React dashboard for visualizing a home network. Use the network selector beside the breadcrumbs
to switch between the Actual network and the Dummy network. The selected network
is remembered in localStorage. The dummy network contains fictional devices and
people; its people, assignments, and device types are saved separately from the
actual network. The dummy network includes an example **New** device.
The dashboard has **Overview** (summary and map), **Devices** (searchable full
list), and **People** tabs. Breadcrumbs reflect the current tab; **Home** returns
to Overview. Tabs support arrow keys, Home/End, direct links (`#devices`,
`#people`, `#overview`), and browser Back/Forward. Switching tabs preserves
filters and unfinished forms. **Detect devices** remains available on every tab,
beside the network heading on desktop and below it on mobile.
At 900px and below, a **Controls** button opens a compact panel for
router visibility, theme, and network selection. It supports Escape, dismisses
when clicking or tabbing outside, and leaves desktop controls inline.
Last-scan time and live scan updates sit to the right of **Detect devices**.
The scan notice floats at the top of the viewport without taking up layout
space. It can be dismissed with its close button and returns after a new scan
or network switch.
The local discovery service scans only when requested; it does not connect to a
router API. Search the full list and filter by status, person (including
unassigned devices), or device type. Only one dropdown filter applies at a
time; selecting another replaces it. Reset filters clears the dropdown filter
without clearing search or sorting. Click a column heading to sort, and click
again to reverse the order.
The full list shows each IP address alongside its MAC address when available.
Use the pencil beside a device in the full list to give it a custom name; its
original name remains visible below. Press Enter to save, Escape to cancel, or
clear the custom name to restore the original.
Custom names are saved in IndexedDB separately for each network.
Add people in the People section; Household is included by default. People are
saved in localStorage in the current browser. Assign discovered devices to
people or Household using the device list. Discovered devices start as Other; use the type
selector to categorize them. Assignments and device types are saved in IndexedDB
separately for each detected network. The network map shows only types with
devices, including devices labeled Offline. Each type branches independently
from the shared network connection; types are not chained together. This is a
conceptual view, not a discovery of physical router, switch, or mesh links.
Each scan also reads the operating system's name for the scanned interface's
network: the Windows connection profile, Linux NetworkManager connection name
(requires `nmcli`), or macOS Wi-Fi name from `networksetup`. The name is saved
with the scan and shown as the main heading, in the network selector, map, and footer.
It describes the last scanned network, not necessarily the current connection.
If the name is unavailable (for example, due to Wi-Fi privacy permissions or a
wired macOS connection), a notice is shown and generic labels remain. Names do
not change the network identity used for saved devices and assignments.
On the Actual network, the map checks Google's `https://www.gstatic.com/generate_204`
endpoint automatically about once a minute through the local service. This
reveals your public IP address to Google. **Unreachable** means that endpoint
could not be reached or did not return the expected response; the internet or
the endpoint may be blocked. **Check unavailable** means the local service
could not perform the check. The result reflects the computer's current route,
which may use another interface or a VPN. The Dummy network shows a sample
internet icon without making checks.
The device at `192.168.12.1` is marked **Router**; this is a hint based
on its address, not a confirmed gateway, and the address can be reused.
Use **Show router** beside **Detect devices** to include or hide it across the dashboard, including
counts. Hiding it does not delete scan results or assignments. The router is
hidden by default; the visibility setting is saved in localStorage and restored
when the page is reloaded.
Use the toggle beside the breadcrumbs to switch between the warm ivory light theme and a blue-tinted
dark theme. The theme preference is saved in localStorage in the current browser.
Shared theme and network state are provided by the contexts in `src/contexts`;
device filtering and the add-person form remain local to their components.
Map nodes use the shared `NetworkItem` component for matching card and icon sizes;
the branch lines follow the same shared dimensions on desktop and mobile.
Only the map sits inside its card; the section heading, notices, and captions sit outside.
In the horizontal layout, connector lines stretch to fill the available width
while the cards keep their fixed size.
Green dots with fading trails simulate data flow along 2px connector lines; they are
decorative, not live traffic measurements. Internet flow is shown only when
reachable or viewing the sample network. When the browser reports no network
connection, all flow stops immediately; saved scan results remain visible.
Browser connectivity is a hint, not proof that the scanned LAN is reachable.
An internet-only failure stops the Internet link but retains local network flow.
Reduced-motion preferences disable the animation.

## Getting started

```sh
pnpm install
pnpm run server
```

In another terminal:

```sh
pnpm run dev
```

Open `http://localhost:5173`, select **Actual network**, and use **Detect devices**.
During a scan, the countdown is an estimate based on the previous successful
scan in this session; the first scan uses a rough 30-second estimate. A scan can
take longer, and succeeds only when the results arrive and are saved.
The service listens only on `127.0.0.1:4319`; Vite proxies discovery requests
to it. The discovery integration is available through the development server,
not `pnpm run preview`.

The scanner uses the current default IPv4 route, probes up to 254 usable
addresses, and reads the local neighbor table. Windows and macOS require `ping`
and `arp`; Linux requires `ping` and `ip` (iproute2). Firewalls, client isolation,
sleeping devices, and unavailable neighbor entries can make results incomplete.
Scans retain previously discovered devices and their assignments and types.
Scan histories are stored separately per detected network and restored when
that network is scanned again. If saving fails, the previous results remain
visible and an error is shown.
Newly discovered devices, including those in the first scan, are marked **New**
until the next successful scan; the badge also survives a page reload.
Online means a device responded during the last scan; Unknown means it appeared
in the neighbor table but did not reply. Devices absent from a later scan of the
same detected network are retained and labeled Offline. This means they were not
found in the last scan, not that they are definitely disconnected.
The scanner also asks IPv4 DNS servers on the current network for reverse-DNS
names. Names may be missing, stale, or different from a device's advertised
name; mDNS and NetBIOS are not queried. Devices without a name show their IP
address. The scanner cannot reliably determine device types. Saved results are
stored in IndexedDB and can be stale or belong to a
previously scanned network; scan again to check the current network.
Network identity is based on the interface and IPv4 range, so distinct networks
using the same interface and range may be indistinguishable.
Devices without a MAC address are identified by their IP address, which can
change or be reused; their assignments and types may need to be updated after a scan.

Run focused tests with `pnpm test tests/path-to-test`.
