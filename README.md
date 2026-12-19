# Cabin Service Live Demo — WebRTC edition (localhost / Render)

A self-contained demo of the cabin crew offline service app. One device hosts
a session, other devices join with a 6-digit code, and after pairing all
passenger and order data syncs **directly between devices over WebRTC** —
the server only performs the introductions (signalling).

This matches the real operating model: crew pair their devices on the ground
while Wi-Fi/data is available; once airborne and the internet is gone, sync
continues over the local network for the whole flight.

## What you need

- A laptop with **Node.js** (check: `node --version`; if missing, install the
  LTS from https://nodejs.org)
- A second device (iPhone/iPad/phone) — for local testing, on the same Wi-Fi

## Run it locally

1. Unzip, open Terminal, go into the folder:

   ```
   cd cabin-live-demo-local
   node server.js
   ```

2. The terminal prints two addresses:
   - **Laptop:** http://localhost:3000
   - **Second device:** http://192.168.x.x:3000 (the address shown — same Wi-Fi)

3. Laptop: **Start as Host** → a 6-digit code appears.
4. Second device: open the address in **Safari**, type the code, tap **Join**.
5. Watch the status pills: **Transport: WebRTC (direct)** means pairing
   succeeded and data now flows device-to-device. (If a direct channel cannot
   open, the demo falls back to relaying through the server and the pill says
   so — sync still works, but that path needs the server reachable.)
6. **In-flight test:** after pairing, put the second device in Airplane Mode
   with Wi-Fi back on and keep working — entries keep syncing, because the
   WebRTC connection lives on your local network, not the internet.

Stop the server with **Ctrl+C**.

## Deploy it on Render (standing link for remote testers)

The repo includes `package.json` and `render.yaml`, so Render configures
itself:

1. Push this folder to a GitHub repository.
2. Render dashboard → **New + → Web Service** → connect the repository →
   **Create Web Service** (or New + → Blueprint and pick the repo).
3. Open the `onrender.com` address it gives you. Anyone can now host a
   session and read the join code to a second person anywhere — pairing uses
   the internet (fine on the ground), then data syncs peer-to-peer.

Free-tier note: the service sleeps when idle and takes ~30 seconds to wake
on the first visit.

## How it maps to the real cabin design

| In this demo | In the aircraft |
|---|---|
| This server (signalling only) | A relay hosted on the cabin router — or on the ground, since pairing happens before departure |
| 6-digit join code | Same — or a QR code; both just carry the session identity |
| WebRTC data channels between devices | Same — the actual in-flight sync |
| Server relay fallback | Ground-only convenience; not part of the in-flight design |

## Files

- `server.js` — page server + signalling (Node.js, zero dependencies)
- `public/index.html` — the app: seat map, pop-up passenger dialog, galley
  list, WebRTC pairing and sync, sync log
- `render.yaml`, `package.json` — deployment configuration
