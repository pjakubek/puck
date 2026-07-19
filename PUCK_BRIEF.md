# Puck — Product Brief

## Concept
A Spotify-powered kids' audio box for German Hörspiele (audio stories). Shaped like a hockey puck — a wide, low disc that sits on a shelf or nightstand. Kids tap the touchscreen on the top face to browse series and play episodes. No subscription, no proprietary content figures — just Spotify.

**Working names:** Puck · Wurm (from Ohrwurm, German for earworm)

---

## Physical design

**Form factor:** Disc / cylinder  
**Diameter:** ~170mm  
**Height:** ~55mm  
**Aspect ratio:** matches a real hockey puck (≈3:1 diameter-to-height)

**Materials:**
- Body: matte black anodized aluminum
- Volume ring: circumferential rotating encoder ring around the outer edge, slightly raised, knurled texture, same aluminum
- Base: soft rubber (non-slip, also acts as resonator surface for the downward-firing speaker)
- Screen surround: machined recess flush with the top face

**Key elements (top face, viewed from above):**
- Rectangular touchscreen embedded flush in the center of the top face
- Screen: 4.3" display (~108mm × 65mm), dark bezel
- Status LED: single dot at 12 o'clock position near outer edge (green when playing)
- Power/pause button: inset circle at 3 o'clock on the outer body edge

**Key elements (circumference/side):**
- Volume ring: a raised band running all the way around the device, ~9mm tall, knurled, rotates physically
- USB-C port: flush, at the 6 o'clock position on the base edge

**Key elements (base):**
- Speaker grille: perforated aluminum across most of the base
- Rubber feet ring: around the perimeter

**Color:** Single colorway for launch — matte black. Possibly a warm white variant later.

**Aesthetic:** Braun / Dieter Rams meets hockey equipment. No visible screws. No logos on the face. Brand mark on the base only.

---

## Screen UI (what kids see)

Dark background (#0f1117). The screen shows a grid of Spotify album artwork — 2 columns of large cover tiles. Tap a tile → episode list. Tap an episode → plays immediately. Persistent now-playing bar at the bottom of the screen with ⏮ ⏯ ⏭.

No search. No browse. No keyboard. Ever. Parents control what appears via a Spotify playlist.

---

## Hardware (inside)
- Raspberry Pi 5 (4GB)
- Waveshare 4.3" DSI touchscreen (800×480)
- USB DAC → downward-firing speaker built into base
- SanDisk 32GB microSD
- Official Pi 5 27W USB-C PSU (cable exits from base)
- Pi 5 Active Cooler (vents through side perforations)

---

## Software stack
- React 18 + Vite + Tailwind v4 (frontend)
- Express + Node.js 20 (local backend, token management)
- Spotify Web Playback SDK (audio, runs in Chromium kiosk)
- Spotify Web API + PKCE OAuth (playlist, metadata)
- Chromium in kiosk mode (no cursor, no chrome)

Parents manage content via a Spotify playlist named "Puck" (or "Wurm"). The device reads only from that playlist.

---

## Prompts for ChatGPT mockups

### Product render prompt (hero shot)
> A premium consumer electronics product: a wide, low disc-shaped device resembling an oversized hockey puck, matte black anodized aluminum, approximately 170mm diameter and 55mm tall. The top face has a small rectangular touchscreen (4.3 inch) flush-mounted in the center, showing a dark UI with colorful album cover tiles. A circumferential knurled volume ring runs around the outer edge of the cylinder. A single small green LED dot sits near the top of the face at the 12 o'clock position. The base is perforated aluminum with a rubber ring. Shot on a white studio background, soft directional lighting, product photography, 3/4 view from slightly above. Minimal, Braun-inspired aesthetic.

### Lifestyle shot prompt
> A matte black disc-shaped children's audio device (like a hockey puck, 170mm diameter) sitting on a wooden bedside table in a child's bedroom at night. Warm ambient light. The device's top touchscreen glows softly, showing colorful album artwork tiles. A child's hand reaches toward it. Cozy, calm atmosphere. Product photography aesthetic.

### Top-down view prompt
> Exact top-down (bird's eye) product photo of a matte black anodized aluminum disc device, 170mm diameter. The top face shows a rectangular touchscreen in the center displaying a dark UI with 2 columns of colorful album cover tiles and a now-playing bar at the bottom. A small green LED dot near the edge at 12 o'clock. The outer ring of the disc has a subtle knurled texture. Clean white background, perfectly centered, even lighting.

### Side profile prompt
> Exact side-on profile view of a matte black disc device, approximately 170mm wide and 55mm tall — like an oversized hockey puck. The outer edge has a subtle raised knurled ring for volume control running all the way around. A small inset button visible on the right side. Clean white background, product photography.

---

## Key design decisions
| Decision | Choice |
|----------|--------|
| Form factor | Disc / hockey puck shape |
| Screen position | Top face, flush-mounted, center |
| Screen size | 4.3" (down from 7" — cleaner UI for kids) |
| Volume control | Physical rotating ring on circumference |
| Speaker direction | Downward-firing through perforated base |
| Color | Matte black anodized aluminum (launch) |
| Compute | Raspberry Pi 5 |
| Audio | Spotify Web Playback SDK (Premium required) |
| Content curation | Parent manages a Spotify playlist |
| Companion app | None — web admin panel at hoerspielbox.local |
| NFC cards | Dropped from MVP |
