# Handoff

## Context

The user wants a Vite app to visualize devices connected to their home network.
They chose to start with clearly labeled demo data, rather than a live discovery
backend or existing router integration.

## Current state

- The app is in `C:\Users\matth\dev\repos\home-network`.
- It uses Vite, React, TypeScript, and Lucide icons.
- The dashboard includes sample network summary cards, a category map, a device
  table, search, and online/offline filters. Sample devices are defined in
  `src/App.tsx`. Their IP addresses and other details are fictional.
- No device discovery, router connection, or backend is implemented.
- `npm run build` passed. Vite emitted Lucide module-directive warnings.
- Browser verification was not completed: the temporary Vite server reported
  that it started, but localhost could not be reached from the tools. The
  temporary server was stopped.

## Running

From the app directory, run `npm install` if dependencies are not already
installed, then `npm run dev`. Use `npm run build` to type-check and build.

## Next conversation

Confirm what the user wants to build next. Real network data will require a
local service or a router/API integration; the browser alone cannot reliably
discover local devices.
