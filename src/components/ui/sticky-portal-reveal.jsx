import { useEffect, useRef, useState } from 'react';
import './sticky-portal-reveal.css';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (t) => t * t * (3 - 2 * t);

/** Turns any CSS colour, including a variable such as var(--background), into an rgb() the canvas can paint. */
function resolveColour(value, within, fallback) {
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden';
  probe.style.color = fallback;
  probe.style.color = value;
  within.appendChild(probe);
  const css = getComputedStyle(probe).color;
  probe.remove();
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return fallback;
  g.fillStyle = fallback;
  g.fillStyle = css;
  g.fillRect(0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${gr}, ${b})`;
}

/**
 * Finds a letter's counter, the hole inside it: draws the letter large, then floods outward from its middle
 * through the empty pixels. Returns the counter's box and the letter's ink box, both as shares of the font
 * size from the letter's origin on the baseline.
 */
function counterOf(ch, family, weight) {
  const S = 300;
  const c = document.createElement('canvas');
  c.width = c.height = S * 2;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) {
    return {
      ink: { l: 0, r: 0.7, t: -0.7, b: 0 },
      hole: { l: 0.18, r: 0.52, t: -0.52, b: -0.18 },
    };
  }
  g.font = `${weight} ${S}px ${family}`;
  g.fillText(ch, S * 0.5, S * 1.4);
  const { data } = g.getImageData(0, 0, S * 2, S * 2);
  const ink = (x, y) => data[(y * S * 2 + x) * 4 + 3] > 127;

  let l = S * 2;
  let t = S * 2;
  let r = 0;
  let b = 0;
  for (let y = 0; y < S * 2; y++) {
    for (let x = 0; x < S * 2; x++) {
      if (ink(x, y)) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
    }
  }
  const box = { l, t, r, b };

  // Start from the middle of the ink, or the first empty pixel to its right.
  let sx = Math.round((l + r) / 2);
  const sy = Math.round((t + b) / 2);
  while (sx < r && ink(sx, sy)) sx++;

  const seen = new Uint8Array(S * S * 4);
  const stack = [sx, sy];
  let cl = sx;
  let ct = sy;
  let cr = sx;
  let cb = sy;
  let open = false;

  while (stack.length) {
    const y = stack.pop();
    const x = stack.pop();
    if (x <= l || x >= r || y <= t || y >= b) {
      open = true;
      break;
    }
    const i = y * S * 2 + x;
    if (seen[i] || ink(x, y)) continue;
    seen[i] = 1;
    cl = Math.min(cl, x);
    cr = Math.max(cr, x);
    ct = Math.min(ct, y);
    cb = Math.max(cb, y);
    stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }

  // A letter with no closed counter: fall back to a hole half the size of the letter.
  if (open) {
    cl = l + (r - l) * 0.3;
    ct = t + (b - t) * 0.3;
    cr = r - (r - l) * 0.3;
    cb = b - (b - t) * 0.3;
  }

  const f = (v, o) => (v - o) / S;
  return {
    ink: {
      l: f(box.l, S * 0.5),
      r: f(box.r, S * 0.5),
      t: f(box.t, S * 1.4),
      b: f(box.b, S * 1.4),
    },
    hole: {
      l: f(cl, S * 0.5),
      r: f(cr + 1, S * 0.5),
      t: f(ct, S * 1.4),
      b: f(cb + 1, S * 1.4),
    },
  };
}

/**
 * StickyPortalReveal — zooms straight through the counter of a letter in `word`
 * on scroll. Works standalone as a section, or in `overlay` mode fused onto an
 * existing sticky hero stage (reading the exact DOM rect of the hero wordmark).
 */
export function StickyPortalReveal({
  word = 'PORTFOLIO',
  letter,
  image,
  children,
  length = 2.0,
  ground = '#000000',
  ink = '#e4e4e7',
  weight = 800,
  letterSpacing = -0.025,
  metallic = true,
  hintText = 'Scroll',
  className = '',
  overlay = false,
  active = true,
  scrollTargetRef,
  getAnchorEl,
  onProgress,
}) {
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const photoWrapRef = useRef(null);
  const photoRef = useRef(null);
  const hintRef = useRef(null);
  const [arrived, setArrived] = useState(false);

  const onProgressRef = useRef(onProgress);
  const getAnchorElRef = useRef(getAnchorEl);
  useEffect(() => {
    onProgressRef.current = onProgress;
    getAnchorElRef.current = getAnchorEl;
  }, [onProgress, getAnchorEl]);

  const foundIdx = [...word].findIndex((ch) => 'oO0'.includes(ch));
  const pick = letter ?? Math.max(0, foundIdx);

  useEffect(() => {
    const el = scrollTargetRef?.current ?? hostRef.current;
    const stage = stageRef.current;
    const cv = canvasRef.current;
    const photoWrap = photoWrapRef.current;
    const photoEl = photoRef.current;
    const hintEl = hintRef.current;
    if (!el || !stage || !cv || !photoWrap || !photoEl) return;

    const g = cv.getContext('2d');
    if (!g) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let p = 0;
    let frame = 0;
    let running = false;
    let visible = true;
    let landed = false;
    let then = performance.now();
    let mark = null;
    let size = { w: 0, h: 0, dpr: 1 };
    let drawn = '';
    let k = 0;
    let colours = { ground: '#000000', ink: '#e4e4e7' };
    let disposed = false;

    const recolour = () => {
      colours = {
        ground: resolveColour(ground, el, '#000000'),
        ink: resolveColour(ink, el, '#e4e4e7'),
      };
      drawn = '';
      draw(k);
    };

    const draw = (nextK) => {
      if (!mark || !size.w) return;
      const { w, h, dpr } = size;
      const key = `${nextK.toFixed(5)}|${w}|${h}|${colours.ground}|${colours.ink}|${active ? 1 : 0}`;
      if (key === drawn) return;
      drawn = key;

      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      if (nextK >= 1) return;

      // How far in: enough that all screen corners sit comfortably inside the counter.
      const full = Math.hypot(w / 2 / (mark.ax * 0.96), h / 2 / (mark.ay * 0.96));
      const z = nextK * 0.7 + smooth(nextK) * 0.3;
      const s = full ** z;
      const m = smooth(clamp(nextK * 1.25, 0, 1));
      const tx = mark.cx + (w / 2 - mark.cx) * m;
      const ty = mark.cy + (h / 2 - mark.cy) * m;

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = colours.ground;
      g.fillRect(0, 0, w, h);

      g.setTransform(
        dpr * s,
        0,
        0,
        dpr * s,
        dpr * (tx - mark.cx * s),
        dpr * (ty - mark.cy * s)
      );
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.ellipse(mark.cx, mark.cy, mark.hx, mark.hy, 0, 0, Math.PI * 2);
      g.fill();

      g.globalCompositeOperation = 'source-over';
      g.font = mark.font;
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      if ('fontKerning' in g) g.fontKerning = 'normal';
      if ('letterSpacing' in g) {
        g.letterSpacing = `${letterSpacing * mark.size}px`;
      }

      if (metallic) {
        const grad = g.createLinearGradient(0, mark.y - mark.ascent, 0, mark.y + mark.descent);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.44, '#e4e4e7');
        grad.addColorStop(1, '#82828c');
        g.fillStyle = grad;
      } else {
        g.fillStyle = colours.ink;
      }
      g.fillText(word, mark.x, mark.y);

      if (!overlay) {
        photoWrap.style.opacity = '1';
      }
    };

    const measure = () => {
      if (disposed) return;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      size = { w, h, dpr };

      const anchorEl = getAnchorElRef.current?.();
      const family = anchorEl
        ? getComputedStyle(anchorEl).fontFamily
        : getComputedStyle(cv).fontFamily;

      let fit = 100;
      let font = `${weight} ${fit}px ${family}`;
      let x = w / 2;
      let y = h / 2;
      let ascent = fit * 0.72;
      let descent = fit * 0.02;

      if (anchorEl) {
        const sr = stage.getBoundingClientRect();
        const ar = anchorEl.getBoundingClientRect();
        fit = parseFloat(getComputedStyle(anchorEl).fontSize) || 100;
        font = `${weight} ${fit}px ${family}`;
        g.font = font;
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        if ('fontKerning' in g) g.fontKerning = 'normal';
        if ('letterSpacing' in g) {
          g.letterSpacing = `${letterSpacing * fit}px`;
        }
        const whole = g.measureText(word);
        ascent = whole.actualBoundingBoxAscent;
        descent = whole.actualBoundingBoxDescent;
        // Center by advance width to match CSS `text-align: center` identically
        x = ar.left - sr.left + (ar.width - whole.width) / 2;
        y =
          ar.top -
          sr.top +
          ar.height / 2 +
          (whole.actualBoundingBoxAscent - whole.actualBoundingBoxDescent) / 2;
      } else {
        g.font = `${weight} 100px ${family}`;
        if ('letterSpacing' in g) {
          g.letterSpacing = `${letterSpacing * 100}px`;
        }
        const probe = g.measureText(word);
        const inkWidth = Math.max(
          1,
          probe.actualBoundingBoxRight + probe.actualBoundingBoxLeft
        );
        fit = Math.min(
          ((w * (w < 640 ? 0.9 : 0.86)) / inkWidth) * 100,
          h * 0.55
        );
        font = `${weight} ${fit}px ${family}`;
        g.font = font;
        if ('letterSpacing' in g) {
          g.letterSpacing = `${letterSpacing * fit}px`;
        }
        const whole = g.measureText(word);
        ascent = whole.actualBoundingBoxAscent;
        descent = whole.actualBoundingBoxDescent;
        x =
          w / 2 -
          (whole.actualBoundingBoxRight - whole.actualBoundingBoxLeft) / 2;
        y =
          h / 2 +
          (whole.actualBoundingBoxAscent - whole.actualBoundingBoxDescent) / 2;
      }

      const prefixWidth = g.measureText(word.slice(0, pick)).width;
      const lx = x + prefixWidth;
      const { ink: box, hole } = counterOf(word[pick] ?? 'O', family, weight);
      const ax = ((hole.r - hole.l) / 2) * fit;
      const ay = ((hole.b - hole.t) / 2) * fit;
      const hx = (ax + ((box.r - box.l) / 2) * fit) / 2;
      const hy = (ay + ((box.b - box.t) / 2) * fit) / 2;

      mark = {
        font,
        size: fit,
        x,
        y,
        ascent,
        descent,
        cx: lx + ((hole.l + hole.r) / 2) * fit,
        cy: y + ((hole.t + hole.b) / 2) * fit,
        hx,
        hy,
        ax,
        ay,
      };
      drawn = '';
      draw(k);
      wake();
    };

    const tick = (now) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;

      const b = el.getBoundingClientRect();
      const range = Math.max(1, b.height - window.innerHeight);
      const target = active ? clamp(-b.top / range, 0, 1) : 0;

      p =
        reduced || !active || Math.abs(target - p) > 0.5
          ? target
          : p + (target - p) * (1 - Math.exp(-dt * 8));
      if (Math.abs(target - p) < 0.0002) p = target;

      k = clamp(p / 0.84, 0, 1);

      if (overlay) {
        // Clean handoff onto the Hero's PORTFOLIO canvas with zero double-vision ghost
        const portalVisible = active && p > 0.002;
        stage.style.opacity = portalVisible ? '1' : '0';
        stage.style.pointerEvents = p > 0.86 ? 'auto' : 'none';
        photoWrap.style.opacity = portalVisible ? '1' : '0';
      }

      draw(k);

      // Subtle parallax depth on the portrait/scene inside the O aperture
      const e = k * 0.6 + smooth(k) * 0.4;
      photoEl.style.transform = `translate3d(0, ${((1 - e) * window.innerHeight * 0.06).toFixed(1)}px, 0) scale(${(1.24 - 0.24 * e).toFixed(4)})`;

      if (hintEl) {
        hintEl.style.opacity = active
          ? (0.62 * (1 - clamp(p / 0.06, 0, 1))).toFixed(3)
          : '0';
      }

      if (!landed && p > 0.9) {
        landed = true;
        setArrived(true);
      } else if (landed && p < 0.84) {
        landed = false;
        setArrived(false);
      }

      if (active) {
        onProgressRef.current?.(p, k);
      }

      running = visible && active && p !== target;
      if (running) {
        frame = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (disposed || running || !visible) return;
      running = true;
      then = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(el);

    const themed = new MutationObserver(recolour);
    themed.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    });
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', recolour);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', measure, { passive: true });

    const ro = new ResizeObserver(measure);
    ro.observe(cv);

    recolour();
    measure();
    document.fonts?.ready.then(measure);
    document.fonts?.addEventListener('loadingdone', measure);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', measure);
      io.disconnect();
      ro.disconnect();
      themed.disconnect();
      scheme.removeEventListener('change', recolour);
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [word, pick, ground, ink, weight, letterSpacing, metallic, overlay, active, scrollTargetRef]);

  const stageMarkup = (
    <div
      ref={stageRef}
      className={`spr-stage ${overlay ? 'spr-stage-overlay' : 'spr-stage-sticky'}`}
      aria-hidden={!active && overlay ? 'true' : undefined}
    >
      <div ref={photoWrapRef} className="spr-photo-wrap">
        {image?.src && (
          <img
            ref={photoRef}
            src={image.src}
            alt={image.alt || ''}
            className="spr-photo"
          />
        )}
        <div className="spr-photo-scrim" aria-hidden="true" />
      </div>

      <canvas ref={canvasRef} aria-hidden="true" className="spr-canvas" />

      {!overlay && <h2 className="sr-only">{word}</h2>}

      {hintText && (
        <p ref={hintRef} aria-hidden="true" className="spr-hint">
          {hintText}
        </p>
      )}

      <div data-arrived={arrived} className="spr-outro">
        {children}
      </div>
    </div>
  );

  if (overlay) {
    return stageMarkup;
  }

  return (
    <section
      ref={hostRef}
      className={`spr-section ${className}`}
      style={{ height: `${(length + 1) * 100}svh`, background: ground }}
    >
      {stageMarkup}
    </section>
  );
}

export default StickyPortalReveal;
