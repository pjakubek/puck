# HörspielBox — Project Brief & Technical Specification

> Drop this file into your project root and reference it in Claude Code as context.
> Start with: "Read HOERSPIELBOX.md and scaffold the project structure."

---

## Product vision

A Spotify-powered audio box for German Hörspiele (kids' audio stories). Solves the Tiger Box's
UX failures — laggy Android, unreliable touchscreen, frozen menus — by replacing the entire
software stack with a custom React UI running on a Raspberry Pi 5.

**What makes it different from Tonie Box:**
- Full Spotify library (not proprietary content)
- Touchscreen for browsing series and episodes
- Optional NFC card magic for younger kids (reusable, re-linkable, cost ~€0.50/card)
- No per-title purchase; user brings their own Spotify Premium

**Business model:** Sell the hardware once (target €90–130). No subscription. User brings their
own Spotify Premium or Family plan.

---

## Hardware (MVP bill of materials)

| Component | Specific Part | Price |
|-----------|--------------|-------|
| Compute | Raspberry Pi 5 (4GB RAM) | €65 |
| Cooler | Raspberry Pi Active Cooler (official) | €8 |
| Display | Raspberry Pi Touch Display 2 (7") | €80 |
| Audio | UGREEN USB-C to 3.5mm DAC adapter | €12 |
| NFC reader | ACR122U USB NFC reader (Phase 2) | €32 |
| Storage | SanDisk 32GB microSD Endurance | €10 |
| Power | Official Pi 5 27W USB-C PSU | €12 |
| **MVP total** | | **~€220** |

Add a powered compact speaker (€25–40) and enclosure separately.

**Preferred physical form factor:** Landscape orientation (Braun-inspired), aluminum body,
woven fabric speaker zone on the left ~38% of face, walnut accent rail at bottom, physical
volume knob on the right edge. See design notes at end of file.

---

## Software architecture

```
[Chromium kiosk → http://localhost:3000]
         │
    ┌────┴─────────────────────────────────┐
    │         React 18 + Vite              │
    │  ┌─────────────────────────────────┐ │
    │  │  Library view (3-col grid)      │ │
    │  │  Episode view (episode list)    │ │
    │  │  Now Playing bar (persistent)   │ │
    │  │  Admin view (/admin route)      │ │
    │  └────────────┬────────────────────┘ │
    │  Spotify Web Playback SDK (audio)    │
    └─────────────────┬────────────────────┘
                      │ http://localhost:3000
         ┌────────────┴──────────────────────┐
         │     Node.js 20 / Express          │
         │  GET  /api/playlist    curated library    │
         │  GET  /api/token       current token      │
         │  POST /api/nfc/scan    NFC card event     │
         │  GET  /admin           parent web panel   │
         │  GET  /callback        Spotify OAuth      │
         └────────────┬──────────────────────┘
                      │ HTTP POST
    ┌─────────────────┴──────────────────────┐
    │  Python NFC daemon (nfcpy + ACR122U)   │
    │  Reads card UID → POST /api/nfc/scan   │
    └────────────────────────────────────────┘
```

### Technology choices

| Layer | Technology | Why |
|-------|-----------|-----|
| OS | Raspberry Pi OS Bookworm 64-bit Lite | Official, well-supported |
| Display server | Openbox + Chromium kiosk | Minimal, fast boot |
| Frontend | React 18 + Vite | Fast dev cycle, component reuse |
| Backend | Node.js 20 LTS + Express | Same language as frontend, good Spotify SDK |
| Audio | Spotify Web Playback SDK | Official, DRM-compliant, runs in Chromium |
| NFC | Python 3 + nfcpy | Mature library for ACR122U |
| Hostname | avahi-daemon (mDNS) | Enables `hoerspielbox.local` on home WiFi |

---

## Spotify integration

### One-time developer setup

1. Register at `https://developer.spotify.com/dashboard`
2. Create a new app, note `Client ID` and `Client Secret`
3. Add redirect URI: `http://localhost:3000/callback`
4. Required OAuth scopes:
   ```
   streaming
   user-read-playback-state
   user-modify-playback-state
   playlist-read-private
   user-read-email
   user-read-private
   ```
5. Note: Spotify Premium is required for Web Playback SDK. Free accounts cannot use it.

### Curated library mechanism

- Parent creates a Spotify playlist named exactly **`HörspielBox`**
- Backend fetches all user playlists via `GET /v1/me/playlists`, matches by name, stores ID
- Only items in this playlist are visible to kids — no search, no browse, no keyboard
- NFC card UID → Spotify album URI mapping stored in `data/nfc-map.json`
- Parent manages the playlist normally in the Spotify app; device reflects changes on next load

### Token management

Use PKCE (Proof Key for Code Exchange) flow for OAuth. No server-side secret needed.
Store refresh token in `data/auth.json`. Auto-refresh before expiry using a cron-like check
in the Express middleware.

### Key API calls

```javascript
// Fetch curated playlist
GET /v1/me/playlists → find playlist named "HörspielBox" → store playlist_id

// Fetch playlist tracks (album art + metadata)
GET /v1/playlists/{playlist_id}/tracks?fields=items(track(id,name,album(id,name,images)))

// Start playback via Web Playback SDK (not REST API)
player.togglePlay() / player.nextTrack() / player.previousTrack()

// Seek to position (resume from saved state)
player.seek(positionMs)
```

---

## Environment variables

Create a `.env` file at project root (never commit this):

```bash
SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_REDIRECT_URI=http://localhost:3000/callback
PORT=3000
NODE_ENV=production
```

No `SPOTIFY_CLIENT_SECRET` needed for PKCE flow.

---

## Kids UI specification

### Library view (default screen)

- Background: `#0f1117` (deep dark)
- 3-column grid of Spotify album artwork tiles
- Tile: full-bleed cover image + series name below (12px, white)
- Active/playing tile: `#1DB954` (Spotify green) border 2px
- Tap tile → navigate to Episode view for that series
- No search bar, no text input, no visible keyboard ever
- If playlist has >12 items: horizontal scroll OR paginate (no vertical scroll — clumsy on touch)

### Episode view

- Back button (top left, large tap target) → Library
- Series cover (large) + series name at top
- Scrollable list of episodes: small cover + episode title + duration
- Currently playing episode highlighted with green left border + play icon
- Tap episode → immediate playback start; progress bar shows position
- Long-press episode → "Start from beginning" option

### Now Playing bar (always visible, bottom)

```
┌────────────────────────────────────────────────────┐
│ [cover 38×38] Series name – Episode title          │
│               ████░░░░░░░░░░░░░░░░░░  [⏮] [⏯] [⏭] │
└────────────────────────────────────────────────────┘
```

- Cover thumbnail (38×38px, 6px radius)
- Title text (12px, ellipsis overflow)
- Progress bar (3px tall, tappable to seek)
- ⏮ / ⏯ / ⏭ buttons: minimum 44×44px touch targets
- Volume: on-screen slider hidden by default, swipe up to reveal

### Auto-resume on boot

On startup, read `data/playback-state.json`:
```json
{ "albumId": "spotify:album:xxx", "trackId": "...", "positionMs": 124000 }
```
Auto-start playback from saved position after 2-second delay (let SDK initialize).

---

## Parent admin panel (`/admin`)

Served at `http://hoerspielbox.local/admin` — no app install needed, works in any browser
on home WiFi.

### Features

1. **Library overview** — shows current HörspielBox playlist contents with a link to open it in Spotify
2. **NFC card management:**
   - List of paired cards (UID → album name)
   - "Pair new card" flow: tap card on reader → device shows UID → select album from dropdown → save
   - "Forget card" button per entry
3. **Settings:**
   - Default volume (0–100)
   - Sleep timer (off after N minutes of playback)
   - Screen brightness (0–100, via `xrandr` or `ddcutil`)
   - Kid-lock toggle (hides admin route from main UI)

---

## Project file structure

```
hoerspielbox/
├── client/                          # React (Vite) frontend
│   ├── src/
│   │   ├── App.jsx                  # Router: Library / Episodes / Admin
│   │   ├── views/
│   │   │   ├── Library.jsx          # 3-col series grid
│   │   │   ├── Episodes.jsx         # Episode list for one series
│   │   │   └── Admin.jsx            # Parent admin panel
│   │   ├── components/
│   │   │   ├── NowPlayingBar.jsx    # Persistent bottom bar
│   │   │   ├── AlbumTile.jsx        # Single grid tile
│   │   │   └── EpisodeRow.jsx       # Single episode list item
│   │   └── hooks/
│   │       ├── useSpotify.js        # Web Playback SDK wrapper + state
│   │       ├── usePlaylist.js       # Fetch + cache curated playlist
│   │       └── useNfc.js            # WebSocket listener for NFC events
│   ├── index.html
│   └── vite.config.js               # Proxy /api → localhost:3000
│
├── server/
│   ├── index.js                     # Express entry point
│   ├── routes/
│   │   ├── auth.js                  # Spotify PKCE OAuth + token refresh
│   │   ├── playlist.js              # GET /api/playlist
│   │   ├── nfc.js                   # POST /api/nfc/scan + WebSocket relay
│   │   └── admin.js                 # Admin panel API routes
│   └── middleware/
│       └── tokenRefresh.js          # Auto-refresh Spotify token
│
├── nfc-daemon/
│   └── scanner.py                   # ACR122U reader → POST /api/nfc/scan
│
├── data/                            # Runtime data (gitignored)
│   ├── auth.json                    # { access_token, refresh_token, expires_at }
│   ├── nfc-map.json                 # { "uid_hex": "spotify:album:xxx" }
│   └── playback-state.json          # { albumId, trackId, positionMs }
│
├── scripts/
│   └── setup-kiosk.sh               # Full Pi OS setup script
│
├── .env                             # SPOTIFY_CLIENT_ID, PORT (gitignored)
├── .env.example                     # Template to commit
├── package.json                     # Root workspace (client + server)
└── HOERSPIELBOX.md                  # This file
```

---

## Raspberry Pi setup

```bash
# ── 1. Flash Pi OS Bookworm Lite (64-bit) ───────────────────────────────────
# Use Raspberry Pi Imager. Enable SSH. Set hostname: hoerspielbox

# ── 2. Node.js 20 LTS ───────────────────────────────────────────────────────
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# ── 3. Display server + browser ─────────────────────────────────────────────
sudo apt install -y xorg openbox chromium-browser unclutter
# unclutter hides the mouse cursor after inactivity

# ── 4. mDNS (enables hoerspielbox.local) ────────────────────────────────────
sudo apt install -y avahi-daemon

# ── 5. Python NFC ────────────────────────────────────────────────────────────
sudo apt install -y python3-pip libpcsclite-dev pcscd
pip install nfcpy --break-system-packages

# ── 6. Auto-login as user 'pi' ───────────────────────────────────────────────
# Use raspi-config → System Options → Boot / Auto Login → Desktop Autologin

# ── 7. Kiosk autostart ───────────────────────────────────────────────────────
mkdir -p ~/.config/openbox
cat > ~/.config/openbox/autostart << 'EOF'
# Hide cursor
unclutter -idle 0.1 -root &
# Start backend
cd /home/pi/hoerspielbox && node server/index.js >> /tmp/server.log 2>&1 &
# Wait for server, then launch browser
sleep 4
chromium-browser \
  --kiosk \
  --noerrdialogs \
  --disable-infobars \
  --no-first-run \
  --disable-translate \
  --disable-features=TranslateUI \
  --check-for-update-interval=31536000 \
  http://localhost:3000 &
EOF

# ── 8. Start NFC daemon on boot (if using NFC) ───────────────────────────────
# Add to /etc/rc.local before 'exit 0':
# python3 /home/pi/hoerspielbox/nfc-daemon/scanner.py &
```

---

## NFC daemon (nfc-daemon/scanner.py)

```python
import nfc
import requests
import json

SERVER_URL = "http://localhost:3000/api/nfc/scan"

def on_connect(tag):
    uid = tag.identifier.hex()
    print(f"Card tapped: {uid}")
    try:
        requests.post(SERVER_URL, json={"uid": uid}, timeout=2)
    except Exception as e:
        print(f"Server unreachable: {e}")
    return True  # keep scanning

with nfc.ContactlessFrontend("usb") as clf:
    print("NFC daemon ready")
    while True:
        clf.connect(rdwr={"on-connect": on_connect})
```

---

## Development roadmap

### Phase 1 — Software MVP, laptop only (Week 1–2)

Everything runs on your Mac/PC. No Pi needed yet.

- [ ] Spotify PKCE OAuth flow → access token obtained
- [ ] `/api/playlist` returns HörspielBox playlist items (artwork URLs, titles)
- [ ] Library grid renders correctly in browser (3 columns, cover images)
- [ ] Web Playback SDK initialises → audio plays in browser tab
- [ ] Tap tile → episode list view
- [ ] Tap episode → playback starts
- [ ] Now Playing bar with ⏮/⏯/⏭ working
- [ ] Progress bar updates during playback

### Phase 2 — Pi hardware integration (Week 3–4)

- [ ] Pi 5 boots with Touch Display 2 connected
- [ ] Chromium kiosk mode: no cursor, no title bar, fullscreen
- [ ] Code deployed to Pi, auto-starts on boot
- [ ] USB DAC audio verified (UGREEN → 3.5mm → speaker)
- [ ] mDNS working: `http://hoerspielbox.local` accessible from phone
- [ ] Touch responsiveness acceptable (target: <150ms tap response)
- [ ] Physical enclosure v1 (wood board or 3D print)

### Phase 3 — NFC + polish (Week 5–6)

- [ ] ACR122U NFC reader recognised by Pi
- [ ] Python daemon running, logs card UIDs
- [ ] NFC card pairing via `/admin` panel
- [ ] Tapping card triggers correct album playback
- [ ] Auto-resume from last position on boot
- [ ] Sleep timer (configurable via admin)
- [ ] Volume control (on-screen slider functional)

---

## Known constraints and decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Spotify auth flow | PKCE (no client secret) | Safer for a device in the home |
| Audio backend | Web Playback SDK (not librespot) | Official, DRM-compliant, valid for commercial path |
| Display orientation | Landscape | Natural for shelf placement, less tip-over risk |
| Kiosk browser | Chromium | Only browser with stable Web Playback SDK on ARM Linux |
| Companion app | None (web panel at /admin) | No app store, works on any device, simpler to ship |
| Spotify Premium | Required | Web Playback SDK does not work with free accounts |
| Node version | 20 LTS | Stable, long-term support through 2026+ |

---

## Physical design reference

**Recommended: Das Radio concept**
- Landscape orientation (~22cm W × 14cm H × 6cm D)
- Front face: aluminum, woven fabric speaker zone (left 38%), screen (right 55%)
- Bottom rail: walnut veneer or stained wood, rubber feet
- Right edge: physical rotary encoder for volume (KY-040, GPIO pins 17/18/27)
- Enclosure for MVP: laser-cut MDF or 3D-printed ABS
- Production: aluminum extrusion body + injection-molded polycarbonate trim

**Rotary encoder wiring (volume knob, optional):**
```
KY-040 → Pi 5 GPIO
CLK → GPIO 17
DT  → GPIO 18
SW  → GPIO 27 (push to mute)
VCC → 3.3V
GND → GND
```
Handle in a separate Node.js GPIO script using `onoff` or `rpio` package.
Send volume change events to Express via POST `/api/volume`.

---

## Useful links

- Spotify Web Playback SDK docs: https://developer.spotify.com/documentation/web-playback-sdk
- Spotify Web API reference: https://developer.spotify.com/documentation/web-api
- Spotify Developer Dashboard: https://developer.spotify.com/dashboard
- nfcpy documentation: https://nfcpy.readthedocs.io
- ACR122U Linux setup: https://ludovicrousseau.blogspot.com/2013/11/acr122u-serial-driver.html
- Raspberry Pi OS Bookworm: https://www.raspberrypi.com/software/
