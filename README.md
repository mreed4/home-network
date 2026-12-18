# Home network dashboard

This home-network dashboard is built with React, Vite, and a local Node service.
Explore a sample network or scan your own devices, organize them by person and type,
and view connection events and speed estimates.

## Screenshots

The map in light mode:

![Sample network map in light mode](docs/screenshots/map.png)

The device list in dark mode:

![Sample device list in dark mode](docs/screenshots/devices.png)

The People section on Overview:

![Sample people and network controls on Overview](docs/screenshots/overview-people.png)

## Get started

Install dependencies and start the local service:

```sh
pnpm install
pnpm run server
```

In another terminal, start the app:

```sh
pnpm run dev
```

Open [localhost:5173](http://localhost:5173), choose **Actual network**, and select
**Detect devices**. Choose **Dummy network** to explore without scanning.

The service listens on `127.0.0.1:4319`; Vite forwards API requests to it.
Discovery requires the development server and does not work with `pnpm run preview`.
Restart the service after updating backend code.

## Using the dashboard

- **Overview:** See device counts, the map or speed history, and the device list.
- **Map:** See devices last observed online. **Show devices** expands each group.
- **Speed:** View download, upload, and latency estimates and run a test.
- **Devices:** Search, sort, filter, rename, and assign devices to people or types.
- **People:** Add people; Household is available by default. On Overview, the
  add-person form sits beside the People heading.
- **Events:** Review scans, device status changes, and connectivity events.

The app checks the current network on startup, when the browser reconnects, and
about once a minute. Detected networks appear in the footer chooser; selecting a
saved network shows its last scan. The app follows a newly detected connection.
Device scans are still manual, and saved networks are not checked until connected.
The controls near the
heading show the router or switch themes. **Add test notice** temporarily adds a
notice to the floating stack; dismiss each notice with its close button or Escape
(briefly pause between presses). On smaller screens those controls move into a menu, and a page dropdown
replaces the tabs. Preferences and unfinished forms remain available when
switching pages. Pages also support direct links and browser navigation.

The map is conceptual: its branches do not show physical connections, and the
animated flow does not represent live traffic or actual speeds. Flow stops when
the browser reports no connection or the internet check is unreachable. Dummy
mode includes a **Demo internet** switch that simulates an outage without
affecting your network or event log.

## Device discovery

**Detect devices** runs a full scan on demand. While the app is open on Actual,
saved device addresses are also checked about once a minute. These checks can
show a returning device as Online, but do not discover new devices; run another
scan for those. Checks stop in Dummy mode or when the app is closed.
They are skipped if the current network differs from the saved scan.

- **Online:** The device responded to its latest scan or check.
- **Offline:** The device was not found in a later scan; it may still be connected.
- **Unknown:** The device was seen but did not respond, or its status could not
  be confirmed by a check.

Firewalls, sleeping devices, and devices that block ping can cause incomplete
results. A saved MAC address must match the neighbor table for a status check to
mark the device Online. Devices without a MAC are identified by IP, which can
change or be reused; a device that changes IP needs another scan.

The scanner uses the current default IPv4 route, probes up to 254 addresses,
and reads the local neighbor table. It needs `ping` and `arp` on Windows or
macOS, or `ping` and `ip` (iproute2) on Linux. Device names are looked up using
local DNS and, if needed, local mDNS. Some devices do not advertise a name;
you can rename them manually. NetBIOS is not queried. Device and network name
warnings appear in dismissible floating notices. Network names come from the operating
system; Linux requires `nmcli`, and macOS Wi-Fi names may require permission.

Networks are identified by interface, IPv4 range, and the name reported by the
operating system. Networks with the same name and range may be indistinguishable;
if the name is unavailable, identification is less reliable and device checks
are paused. A saved scan may be stale. The device at `192.168.12.1` is labeled Router as
an address-based hint, not a confirmed gateway.

## Internet and speed checks

On Actual, the local service checks Google's
`https://www.gstatic.com/generate_204` endpoint about once a minute. Google
sees your public IP. **Unreachable** means the endpoint could not be reached or
did not respond as expected; it does not prove that the entire internet is
down. **Check unavailable** means the local service could not perform the
check. Results reflect the computer's current route, which may use a VPN.

Speed tests use `curl` and Cloudflare's public endpoints. Each attempt downloads
2 MB and uploads 0.5 MB of synthetic data: about 2.5 MB per attempt, or
60 MB/day for hourly tests, plus overhead. Cloudflare sees your public IP; no
device details or credentials are sent. Tests are estimates, not continuous
traffic measurements or full-capacity tests. Latency is TCP connection setup
time, not ICMP ping.

Automatic tests run about once an hour per connected network while Actual is open.
Manual and automatic attempts share a 15-minute per-network cooldown; frequent
tests and network changes can use more data. The latest 100 completed results
are kept per network; failed tests do not become zero-speed samples. Older,
unassigned speed history remains in browser storage. To restore it, select the
network it belongs to and choose **Import earlier speed history** on Speed.

Choose a provider in the speed footnote; your selection is saved in this browser.
Available providers include MINTernet, Xfinity, Spectrum, and AT&T. Comparisons
are illustrative, may not match your subscription, and can exceed 100%.

## Data and privacy

The dashboard does not use a router API, collect router traffic, or require router
credentials. Full scans are manual; status, internet, and speed checks run only
as described above. An already-running backend check may finish after the page
closes.

Device scans, names, types, and assignments are stored in IndexedDB by network.
People, preferences, speed history, and the latest 500 events are stored in this
browser's localStorage. Dummy data is kept separately from Actual data.
**Show live events** filters the event list; it does not stop monitoring.
Storage and check failures are reported in the app, and unreadable saved data
is not silently overwritten.

## Development

Run a focused test:

```sh
pnpm test tests/path-to-test
```

Styles are imported in order from [src/style.css](src/style.css). Shared tokens
are in [colors.css](src/styles/colors.css) and
[typography.css](src/styles/typography.css); keep import order intact so
responsive and dark-theme overrides take precedence.
