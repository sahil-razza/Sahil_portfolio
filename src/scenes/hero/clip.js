/**
 * Transparent hero walking-video controller with VP9-alpha capability detection,
 * mobile bandwidth conservation, loop-seam dissolve, and per-frame subject tracking.
 */

export function supportsTransparentWebM() {
  const probe = document.createElement('video');
  const vp9 = probe.canPlayType('video/webm; codecs="vp9"');
  if (!vp9) return false;
  // Safari on macOS/iOS reports partial WebM support in newer releases without VP9 alpha
  const ua = navigator.userAgent;
  const isSafari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox|OPR/.test(ua);
  return !isSafari;
}

export function shouldUseHeroVideo() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection?.saveData) return false;
  // Conserve bandwidth on compact mobile screens by using the crisp poster fallback
  if (matchMedia('(max-width: 760px) and (pointer: coarse)').matches) return false;
  return supportsTransparentWebM();
}

export class Clip {
  constructor({ webm = '', poster = '', trackUrl = '', loopFade = 0.65 } = {}) {
    this.loopFade = loopFade;
    this.ready = false;
    this.hasAlpha = true;
    this.w = 720;
    this.h = 1280;
    this.duration = 0;
    this.fps = 24;
    this.track = null;
    this.lastTime = -1;

    this.el = document.createElement('video');
    this.el.muted = true;
    this.el.playsInline = true;
    this.el.loop = true;
    this.el.autoplay = true;
    this.el.preload = 'auto';
    this.el.crossOrigin = 'anonymous';
    if (poster) this.el.poster = poster;

    if (webm && shouldUseHeroVideo()) {
      const s = document.createElement('source');
      s.src = webm;
      s.type = 'video/webm';
      this.el.appendChild(s);
    }

    this.trackPromise = trackUrl
      ? fetch(trackUrl).then((r) => (r.ok ? r.json() : null)).then((data) => {
        if (data?.track?.length) {
          this.track = data.track;
          this.fps = data.fps || 24;
        }
      }).catch(() => null)
      : Promise.resolve(null);
  }

  whenReady(timeoutMs = 6000) {
    if (!this.el.querySelector('source')) {
      return this.trackPromise.then(() => false);
    }
    const videoPromise = new Promise((resolve) => {
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (ok && this.el.videoWidth > 0) {
          this.ready = true;
          this.w = this.el.videoWidth;
          this.h = this.el.videoHeight;
          this.duration = this.el.duration || 6.04;
        }
        resolve(this.ready);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      this.el.addEventListener('canplay', () => finish(true), { once: true });
      this.el.addEventListener('error', () => finish(false), { once: true });
      this.el.load();
    });
    return Promise.all([videoPromise, this.trackPromise]).then(([ok]) => ok);
  }

  async play() {
    if (!this.ready) return false;
    try {
      await this.el.play();
      return true;
    } catch {
      return false;
    }
  }

  pause() {
    if (!this.ready) return;
    this.el.pause();
  }

  poll() {
    if (!this.ready || this.el.readyState < 2) return false;
    if (this.el.currentTime !== this.lastTime) {
      this.lastTime = this.el.currentTime;
      return true;
    }
    return false;
  }

  /** Normalized subject bounding box [x0, y0, x1, y1] interpolated for current frame. */
  box() {
    if (!this.track || !this.track.length) return [0.24, 0.10, 0.76, 0.94];
    const f = Math.max(0, Math.min(this.track.length - 1, this.el.currentTime * this.fps));
    const i0 = Math.floor(f);
    const i1 = Math.min(this.track.length - 1, i0 + 1);
    const t = f - i0;
    const a = this.track[i0];
    const b = this.track[i1];
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
      a[3] + (b[3] - a[3]) * t,
    ];
  }

  seamFade() {
    if (!this.duration || this.loopFade <= 0) return 1;
    const t = this.el.currentTime;
    if (t >= this.duration - 0.18) {
      return Math.max(0.85, (this.duration - t) / 0.18);
    }
    return 1;
  }
}
