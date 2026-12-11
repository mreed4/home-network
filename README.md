# Homefield

A Vite and React dashboard for visualizing a home network. Use the network selector beside the breadcrumbs
to switch between the Actual network and the Dummy network. The selected network
is remembered in localStorage. The dummy network contains fictional devices and
people; its people, assignments, and device types are saved separately from the
actual network. The dummy network includes an example **New** device.
The dashboard has **Overview** (all sections), **Map**, **Speed**, **Devices** (summary and searchable full
list), **People**, and **Events** tabs. On Overview, switch between Map and Speed below the device summary.
Map is shown by default; the device list follows the selected view.
Breadcrumbs reflect the current tab; **Home** returns
to Overview. Tabs support arrow keys, Home/End, direct links (`#map`,
`#speed`, `#devices`, `#people`, `#events`, `#overview`), and browser Back/Forward. Switching tabs preserves
filters and unfinished forms within each view; Overview and dedicated pages have separate view controls.
**Detect devices** and its scan status appear only on **Overview** and **Devices**,
beside the network heading on desktop and below it on mobile. At 650px and
below, a native **Page** dropdown replaces the tab row. It follows direct
links and browser Back/Forward, while desktop keeps the full tabs.
Pages slide and fade in from the direction of navigation. Desktop page, Overview, and speed-metric
selectors animate their active indicator; reduced-motion settings disable these animations.
On **People**, the name field and **Add person** button appear beside the network
heading on desktop and below it on mobile; Overview keeps its own inline form.
At 900px and below, a **Controls** button opens a compact panel for
router visibility, theme, and network selection. It supports Escape, dismisses
when clicking or tabbing outside, and leaves desktop controls inline.
Last-scan time and live scan updates appear in italics to the left of **Detect devices**.
The scan notice floats at the top of the viewport without taking up layout
space. Its close button saves dismissal in this browser, so refreshing does not
bring back the same notice. A new scan or different network shows a new notice;
the most recently dismissed notice is remembered. The notice waits for saved
scan data to load so it does not flash on refresh.

The **Events** tab keeps the latest 500 events in localStorage in this browser:
scan starts, completions, failures, scan warnings, devices first seen, and
device status changes between scans. Live events record browser online/offline
signals and changes to the existing internet connectivity check (about once a
minute). **Show live events** is a persisted view filter, not a monitoring
switch. Scanning is still on-demand; nothing is collected while the app is
closed. Internet events describe the current connection rather than a saved
scan's network. Router events are explicitly unavailable without a connected
router API/feed; no router credentials, traffic capture, or extra network
probing is used. Backend scripts remain on the server. Dummy mode does not
record or display Actual events. History starts when this feature is used;
older saved scans are not converted into fabricated events. Storage failures
are shown explicitly; unreadable history is not overwritten. The event list
scrolls within its panel and can be focused for keyboard scrolling; source and
retention notes appear below the list.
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
separately for each detected network. The network map shows only Online devices
and types with Online devices, in both compact and expanded views. Offline and
Unknown devices remain available in the full device list. Each type branches independently
from the shared network connection; types are not chained together. This is a
conceptual view, not a discovery of physical router, switch, or mesh links.
Use **Show devices** beside the map heading to expand the type summaries into
individual device cards, grouped by type, with their names, IP addresses, and
last-scanned statuses. Switch it off to return to the compact type counts.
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
The map's **Demo internet** switch simulates an outage only in Dummy mode.
It is shared between the Map and Overview views, does not affect the real
connection or event log, and resets when the app is reloaded.
Internet-check service errors and unreachable endpoint warnings appear in the
shared dismissible floating notice, without moving page content. Dismissal is
remembered across refreshes and repeated polls of the same warning; checks and
connectivity indicators continue.
The device at `192.168.12.1` is marked **Router**; this is a hint based
on its address, not a confirmed gateway, and the address can be reused.
Use **Show router** beside **Detect devices** to include or hide it across the dashboard, including
counts. Hiding it does not delete scan results or assignments. The router is
hidden by default; the visibility setting is saved in localStorage and restored
when the page is reloaded.
Use the toggle beside the breadcrumbs to switch between the softly cool neutral light theme and a blue-tinted
dark theme. The theme preference is saved in localStorage in the current browser.
Shared theme and network state are provided by the contexts in `src/contexts`;
device filtering and the add-person form remain local to their components.
Map nodes use the shared `NetworkItem` component for matching card and icon sizes;
the branch lines follow the same shared dimensions on desktop and mobile.
Only the map sits inside its card; the section heading, notices, and captions sit outside.
In the horizontal layout, connector lines stretch to fill the available width
while the cards keep their fixed size.
Green dots with fading trails simulate data flow along 2px connector lines; they are
decorative, not actual data speeds or live traffic measurements. Branch flow moves outward from the
split on wide layouts and downward on narrow layouts. Internet flow is shown only when
reachable or viewing the sample network. When the browser reports no network
connection or the internet endpoint is unreachable, all flow stops; saved scan
results remain visible. An unreachable result is retained during the next check.
Browser connectivity is a hint, not proof that the scanned LAN is reachable.
Reduced-motion preferences disable the animation.

### Low-data speed history

The **Speed** page includes the most recent download/upload speed estimates, separate averages,
and a bar chart with one bar per completed test. Use the **Download**, **Upload**,
or **Latency** picker to change the chart metric; on small screens it appears as
a dropdown. The chart is a compact, unboxed bar strip with the
newest test on the left; hover
or keyboard-focus a bar for its speed and timestamp. Bars scale to the largest
retained measurement for that metric, not to the provider reference.
A dashed, labeled line marks the arithmetic average for the selected metric,
using the same scale as the bars. Missing latency readings are excluded.
The latest 100 results and the hourly schedule are
saved in localStorage. Averages use all retained completed tests; failures do
not become zero-speed samples. Refreshing or switching dashboard tabs does not
start extra tests. History may span different connections; it describes this
computer's current route, not necessarily the last scanned network.

Choose an internet provider in the speed footnote; the selection is saved in
this browser and shared by Overview and Speed. MINTernet is the default, with
reported typical ranges of **133-415 Mbps down** and **12-55 Mbps up**.
The other providers use explicitly labeled example plans, not a user's actual
subscription: Xfinity Connect More (400/35 Mbps in select markets), Spectrum
Internet 500 (500/20 Mbps), and AT&T Fiber 300 (300/300 Mbps), based on 2025
reports linked in the test details. Plans and speeds vary by location and change
over time. Percentages use these illustrative references (the upper end for
MINTernet), not guarantees or hard caps, and can exceed 100%. Low-data
estimates can underreport capacity and are not proof of provider underperformance.

On the Actual network, the local backend uses the installed **curl** CLI to
download 2 MB and upload 0.5 MB of synthetic data to Cloudflare's public speed
test endpoints. This is about **2.5 MB per hourly attempt**, or **60 MB/day**
when open all day, plus protocol overhead and the small upload response.
Cloudflare sees your public IP; no device details or credentials are sent.
These deliberately small, single-transfer estimates include connection
latency and can underreport fast links. They are not continuous bandwidth
usage measurements or a full-capacity multi-connection speed test.

New tests also record **TCP latency in milliseconds**, using curl's connection
setup time minus DNS lookup time from the same download request. This adds no
test traffic. It is not ICMP ping and may reflect a VPN or proxy. The Speed page
shows the most recent and average latency plus a **Latency** history option; lower is
better. Existing history is preserved, with missing latency excluded from its
chart and average rather than counted as zero.

Use **Run speed test** beside the network heading on the Speed page for a manual
measurement, in the same position as **Detect devices** on Overview and Devices.
The Speed section on Overview also offers the same action and shared cooldown.
Its status sits to the left on desktop; the action moves below the heading on mobile. All attempts,
including failed and automatic tests, start a shared **15-minute manual
cooldown** enforced by the backend and retained in browser storage. The button
shows when another test is available; refreshing does not unlock it. Each
manual attempt moves the next automatic test to one hour later.
Speed-test failures appear in a dismissible floating notice, without shifting
the page content. Dismissal is saved across refreshes and does not cancel the
scheduled retry; a new failed attempt shows a new notice.

The backend coalesces simultaneous requests and reuses results and failures
for hourly automatic checks. Manual tests can request a fresh result after
the 15-minute cooldown; testing every opportunity uses up to about **10 MB/hour**
or **240 MB/day**, plus overhead. Tests continue on other dashboard tabs, but no new tests are started
while the app is closed or Dummy mode is selected. An already-running backend
test may finish after the page closes. Storage and test failures are shown
explicitly. Invalid saved history is preserved, with new results session-only.
Install curl if it is unavailable on the backend computer, and restart
`pnpm run server` after updating the backend.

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

Styles are imported in order from `src/style.css`. Shared color and typography
tokens live in `src/styles/colors.css` and `src/styles/typography.css`; component,
responsive, and dark-theme rules are split into the other files in that directory.
Keep the import order when editing the styles so responsive and theme overrides
retain their precedence.
