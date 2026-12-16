# SAHIL RAZZA — Cinematic Digital Identity (2026–2029)

A framework-free, WebGL2-powered personal portfolio for **Sahil Razza**, B.Tech Artificial Intelligence and Machine Learning student at **Dr. A. P. J. Abdul Kalam Technical University (AKTU)**.

## Running Locally

Start the built-in zero-dependency Node.js server (serves static assets + `POST /api/contact`):

```bash
node server.mjs
```

Then open [http://127.0.0.1:5173](http://127.0.0.1:5173).

## Integrated Personal Media

Configured centrally in `src/config/assets.js`:

- **Profile Photographs**: `assets/images/sahil-profile.jpg` & `assets/images/sahil-about.jpg`
- **Hero Transparent Walking Video**: `assets/videos/sahil-walking-transparent.webm` (VP9 with alpha channel, 24 fps, per-frame subject tracking in `assets/videos/sahil-walking-track.json`)
- **Original Video Backup**: `assets/videos/sahil-walking-original.mp4`
- **Video Poster & Fallback**: `assets/images/sahil-video-poster.jpg`
- **Resume PDF**: `assets/documents/Sahil-Razza-Resume.pdf`
- **Project Registry**: `src/data/projects.js`
