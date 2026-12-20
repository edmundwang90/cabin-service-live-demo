# Cabin Service — Galley Purser & Cabin Crew Fountain QR Sync

An offline-first cabin meal & drink service app built around a simple, non-technical **Galley Purser + Cabin Crew** workflow using **Animated Fountain QR Codes** (Luby Transform / GF(2) fountain codes) in pure Safari—**zero internet, zero Wi-Fi router, and zero app install required in flight**.

## Flight Crew Workflow

1. **Select Device Role (top bar):**
   - **Galley Purser (iPad):** Main screen in the galley showing meal oven tallies, crew check-in status (`Crew 1`, `Crew 2`), and one-tap **`Serve`** buttons.
   - **Cabin Crew 1 / Cabin Crew 2 (Phones):** Fast tap-only aisle order pad (tap seat → tap meal button → tap drink button → Save).
2. **Pre-Flight Briefing:** Purser loads the passenger list and taps **`Share Flight List (Show QR)`** → Crew 1 and Crew 2 tap **`Get Flight List (Scan)`** to load the manifest onto their phones before boarding.
3. **In-Flight Order Taking (Airplane Mode, Wi-Fi Off):** Crew 1 and Crew 2 walk their aisles taking orders completely offline.
4. **Return to Galley (1-Second Fountain QR Sync):**
   - Purser taps **`Receive Crew Orders (Scan)`** on the Galley iPad (camera stays open automatically like a boarding-gate scanner).
   - Crew 1 taps **`Send Orders to Galley (QR)`** and holds their phone screen to the Galley iPad → Fountain QR progress bar fills to `100%` with a confirmation chime, marking **`✓ Crew 1 synced`** and staying open automatically for **Crew 2** right behind them.

## Run Locally

```sh
node server.js
```

- **Laptop (Galley Purser):** `http://localhost:3000`
- **iPhone (Cabin Crew 1 / 2):** `http://192.168.x.x:3000`

## Deploy on Render (HTTPS)

Push to GitHub and deploy as a Render Web Service (`render.yaml` included, zero build dependencies). Over `https://`, iPhones get both **offline Safari reloads in Airplane Mode** and **live instant video scanning**.
