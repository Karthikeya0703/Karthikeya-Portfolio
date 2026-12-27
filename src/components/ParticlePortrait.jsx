import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';

// Precomputed monochrome shade palette (16 levels from dim charcoal to pure white)
const SHADE_PALETTE = Array.from({ length: 16 }, (_, i) => {
  const v = Math.round(72 + (i / 15) * 183);
  return `rgb(${v},${v},${v})`;
});

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

/**
 * Interactive HTML5 Canvas monochrome particle portrait.
 * Samples an RGBA transparent PNG into luminance + edge-aware particles,
 * animates cosmic convergence, subtle ambient float, cursor repulsion/swirl,
 * and scroll-linked dispersion without triggering React re-renders.
 */
const ParticlePortrait = forwardRef(function ParticlePortrait(
  { imageSrc = '/assets/portrait-right.png', reducedMotion = false, className = '' },
  ref
) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    width: 0,
    height: 0,
    dpr: 1,
    particles: [],
    ambient: [],
    subjectAspect: 1.15,
    convergence: reducedMotion ? 1 : 0,
    starfieldAlpha: reducedMotion ? 1 : 0,
    scrollScatter: 0,
    pulseEnergy: 0,
    isVisible: true,
    isTabActive: true,
    needsStaticRedraw: true,
    pointer: {
      x: -9999,
      y: -9999,
      active: false,
      influence: 0,
      vx: 0,
      vy: 0,
      lastX: -9999,
      lastY: -9999,
    },
  });

  useImperativeHandle(ref, () => ({
    setConvergence(val) {
      stateRef.current.convergence = clamp(val, 0, 1);
      stateRef.current.needsStaticRedraw = true;
    },
    setStarfieldAlpha(val) {
      stateRef.current.starfieldAlpha = clamp(val, 0, 1);
      stateRef.current.needsStaticRedraw = true;
    },
    setScrollScatter(val) {
      stateRef.current.scrollScatter = clamp(val, 0, 1);
      stateRef.current.needsStaticRedraw = true;
    },
    resetToIntro() {
      const s = stateRef.current;
      s.convergence = reducedMotion ? 1 : 0;
      s.starfieldAlpha = reducedMotion ? 1 : 0;
      s.scrollScatter = 0;
      s.pulseEnergy = 0;
      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        p.x = p.sx;
        p.y = p.sy;
        p.vx = 0;
        p.vy = 0;
      }
      s.needsStaticRedraw = true;
    },
    triggerPulse(clientX, clientY) {
      if (reducedMotion) return;
      const canvas = canvasRef.current;
      const s = stateRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = typeof clientX === 'number' ? clientX - rect.left : s.width * 0.5;
      const py = typeof clientY === 'number' ? clientY - rect.top : s.height * 0.44;
      const radius = Math.min(s.width, s.height) * 0.36;

      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        const dx = p.x - px;
        const dy = p.y - py;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < radius) {
          const force = (1 - dist / radius) * 18;
          const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.7;
          p.vx += Math.cos(angle) * force;
          p.vy += Math.sin(angle) * force;
        }
      }
      s.pulseEnergy = 1;
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    let resizeTimer = null;

    const computeLayoutRect = (width, height, subjectAspect) => {
      const isMobile = width < 768;
      const isTablet = width >= 768 && width < 1024;

      const maxPortraitH = isMobile
        ? height * 0.54
        : isTablet
          ? height * 0.65
          : height * 0.71;
      const maxPortraitW = isMobile
        ? width * 0.84
        : isTablet
          ? width * 0.62
          : width * 0.46;

      let drawH = maxPortraitH;
      let drawW = drawH * subjectAspect;
      if (drawW > maxPortraitW) {
        drawW = maxPortraitW;
        drawH = drawW / subjectAspect;
      }

      const offsetX = (width - drawW) * 0.5;
      const topBias = isMobile ? 0.13 : 0.088;
      const offsetY = Math.max(58, height * topBias);

      return { offsetX, offsetY, drawW, drawH };
    };

    const retargetParticles = () => {
      const s = stateRef.current;
      if (!s.width || !s.height || !s.particles.length) return;

      const { offsetX, offsetY, drawW, drawH } = computeLayoutRect(
        s.width,
        s.height,
        s.subjectAspect
      );

      const cx = s.width * 0.5;
      const cy = s.height * 0.48;

      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        p.tx = offsetX + p.nx * drawW;
        p.ty = offsetY + p.ny * drawH;
        p.sx =
          cx +
          Math.cos(p.startAngle) *
            (p.startRadius * Math.max(s.width, s.height) * 0.62);
        p.sy =
          cy +
          Math.sin(p.startAngle) *
            (p.startRadius * Math.max(s.width, s.height) * 0.48);

        if (reducedMotion || s.convergence >= 0.999) {
          p.x = p.tx;
          p.y = p.ty;
        }
      }

      for (let i = 0; i < s.ambient.length; i++) {
        const a = s.ambient[i];
        a.x = a.nx * s.width;
        a.y = a.ny * s.height;
      }
      s.needsStaticRedraw = true;
    };

    const buildParticlesFromImage = (img) => {
      const s = stateRef.current;
      const offscreen = document.createElement('canvas');
      const octx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!octx) return;

      // Downscale slightly for fast bounding-box scan
      const scanScale = Math.min(1, 560 / Math.max(img.width, img.height));
      const sw = Math.max(1, Math.round(img.width * scanScale));
      const sh = Math.max(1, Math.round(img.height * scanScale));
      offscreen.width = sw;
      offscreen.height = sh;
      octx.drawImage(img, 0, 0, sw, sh);

      const scanData = octx.getImageData(0, 0, sw, sh).data;
      let minX = sw;
      let minY = sh;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const a = scanData[(y * sw + x) * 4 + 3];
          if (a > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX <= minX || maxY <= minY) {
        minX = 0;
        minY = 0;
        maxX = sw - 1;
        maxY = sh - 1;
      }

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      s.subjectAspect = cropW / cropH;

      // Adaptive sampling grid based on viewport + CPU cores
      const vw = s.width || window.innerWidth;
      const cores = navigator.hardwareConcurrency || 6;
      const perfScale = cores <= 4 ? 0.74 : 1;
      const targetGridCols =
        vw < 768
          ? Math.round(96 * perfScale)
          : vw < 1024
            ? Math.round(126 * perfScale)
            : Math.round(156 * perfScale);
      const targetGridRows = Math.max(60, Math.round(targetGridCols / s.subjectAspect));

      const gridCanvas = document.createElement('canvas');
      const gctx = gridCanvas.getContext('2d', { willReadFrequently: true });
      gridCanvas.width = targetGridCols;
      gridCanvas.height = targetGridRows;
      gctx.drawImage(
        offscreen,
        minX,
        minY,
        cropW,
        cropH,
        0,
        0,
        targetGridCols,
        targetGridRows
      );

      const pixels = gctx.getImageData(0, 0, targetGridCols, targetGridRows).data;
      const nextParticles = [];

      // Deterministic pseudo-random helper for repeatable organic jitter
      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const lumAt = (x, y) => {
        const cx = clamp(x, 0, targetGridCols - 1);
        const cy = clamp(y, 0, targetGridRows - 1);
        const idx = (cy * targetGridCols + cx) * 4;
        return (
          (0.299 * pixels[idx] +
            0.587 * pixels[idx + 1] +
            0.114 * pixels[idx + 2]) /
          255
        );
      };

      for (let y = 0; y < targetGridRows; y++) {
        const nyRaw = y / (targetGridRows - 1);
        for (let x = 0; x < targetGridCols; x++) {
          const idx = (y * targetGridCols + x) * 4;
          const alpha = pixels[idx + 3];
          if (alpha < 34) continue;

          // Soft organic dissolve along bottom table cutoff so lower arms never clash with bottom subtitle
          if (nyRaw > 0.78) {
            const bottomRatio = (nyRaw - 0.78) / 0.22;
            if (rand() < bottomRatio * 0.9) continue;
          }

          const lum = lumAt(x, y);
          const edgeX = Math.abs(lum - lumAt(x + 1, y));
          const edgeY = Math.abs(lum - lumAt(x, y + 1));
          const edge = clamp((edgeX + edgeY) * 1.45, 0, 1);

          // Slightly temper dense lower-shirt plaid brightness so face & hair lead visually
          const torsoAttenuation = nyRaw > 0.5 ? 0.82 : 1.0;
          const intensity = clamp(
            (Math.pow(lum, 0.84) * 0.74 + edge * 0.56 + 0.12) * torsoAttenuation,
            0.1,
            1
          );

          // Sub-grid jitter prevents rigid CRT scanline grid look
          const jx = (rand() - 0.5) / targetGridCols;
          const jy = (rand() - 0.5) / targetGridRows;
          const nx = clamp(x / (targetGridCols - 1) + jx, 0, 1);
          const ny = clamp(nyRaw + jy, 0, 1);

          const shadeIdx = Math.min(15, Math.floor(intensity * 15.99));
          const baseAlpha = clamp((0.24 + intensity * 0.72) * (alpha / 255), 0.14, 0.95);
          const bottomFade =
            nyRaw > 0.74 ? 1 - ((nyRaw - 0.74) / 0.26) * 0.85 : 1;

          const startAngle = rand() * Math.PI * 2;
          const startRadius = 0.16 + Math.pow(rand(), 0.75) * 0.95;

          const scatterAngle = Math.atan2(ny - 0.45, nx - 0.5) + (rand() - 0.5) * 0.8;
          const scatterDist = 80 + rand() * 240;

          nextParticles.push({
            nx,
            ny,
            tx: 0,
            ty: 0,
            sx: 0,
            sy: 0,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            size: vw < 768 ? 0.9 + intensity * 1.0 : 0.85 + intensity * 1.15,
            shadeIdx,
            alpha: baseAlpha * bottomFade,
            delay: rand() * 0.26,
            swirl: (rand() > 0.5 ? 1 : -1) * (0.4 + rand() * 1.2),
            phase: rand() * Math.PI * 2,
            freq: 0.7 + rand() * 1.1,
            amp: 0.45 + rand() * 1.1,
            startAngle,
            startRadius,
            scatterVx: Math.cos(scatterAngle) * scatterDist,
            scatterVy: Math.sin(scatterAngle) * scatterDist - 120,
          });
        }
      }

      // Ambient starfield particles across entire canvas
      const ambientCount = vw < 768 ? 65 : vw < 1024 ? 105 : 155;
      const nextAmbient = [];
      for (let i = 0; i < ambientCount; i++) {
        nextAmbient.push({
          nx: rand(),
          ny: rand(),
          x: 0,
          y: 0,
          size: 0.7 + rand() * 1.3,
          alpha: 0.14 + rand() * 0.42,
          phase: rand() * Math.PI * 2,
          speedX: (rand() - 0.5) * 0.14,
          speedY: -0.06 - rand() * 0.18,
        });
      }

      s.particles = nextParticles;
      s.ambient = nextAmbient;
      retargetParticles();

      if (!reducedMotion) {
        const conv = s.convergence;
        for (let i = 0; i < s.particles.length; i++) {
          const p = s.particles[i];
          const localP = conv >= 0.999 ? 1 : clamp((conv - p.delay) / (1 - p.delay), 0, 1);
          const eased = 1 - Math.pow(1 - localP, 3);
          const swirlFactor = (1 - eased) * p.swirl;
          const dxStart = p.sx - p.tx;
          const dyStart = p.sy - p.ty;
          const cosS = Math.cos(swirlFactor);
          const sinS = Math.sin(swirlFactor);
          p.x = p.tx + (dxStart * cosS - dyStart * sinS) * (1 - eased);
          p.y = p.ty + (dxStart * sinS + dyStart * cosS) * (1 - eased);
        }
      }
      s.needsStaticRedraw = true;
    };

    const syncCanvasSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const s = stateRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      s.width = Math.max(1, Math.round(rect.width));
      s.height = Math.max(1, Math.round(rect.height));
      s.dpr = dpr;

      canvas.width = Math.round(s.width * dpr);
      canvas.height = Math.round(s.height * dpr);
      canvas.style.width = `${s.width}px`;
      canvas.style.height = `${s.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      retargetParticles();
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      syncCanvasSize();
      buildParticlesFromImage(img);
    };
    img.src = imageSrc;

    // ResizeObserver for crisp layout adaptation
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(syncCanvasSize, 60);
    });
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    // IntersectionObserver pauses rAF when hero is scrolled out of view
    const io = new IntersectionObserver(
      ([entry]) => {
        stateRef.current.isVisible = entry.isIntersecting;
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    const onVisibilityChange = () => {
      stateRef.current.isTabActive = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Pointer listeners on parent hero section so text/buttons remain clickable
    const host = canvas.parentElement;
    const onPointerMove = (e) => {
      if (reducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      const ptr = stateRef.current.pointer;
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (ptr.lastX > -9000) {
        ptr.vx = clamp(nx - ptr.lastX, -35, 35);
        ptr.vy = clamp(ny - ptr.lastY, -35, 35);
      }
      ptr.x = nx;
      ptr.y = ny;
      ptr.lastX = nx;
      ptr.lastY = ny;
      ptr.active = true;
    };

    const onPointerLeave = () => {
      const ptr = stateRef.current.pointer;
      ptr.active = false;
      ptr.vx = 0;
      ptr.vy = 0;
      ptr.lastX = -9999;
      ptr.lastY = -9999;
    };

    const onPointerDown = (e) => {
      // Only trigger scatter pulse if not clicking an interactive button/link
      if (e.target.closest('a, button')) return;
      const s = stateRef.current;
      if (s.convergence < 0.7 || reducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const radius = Math.min(s.width, s.height) * 0.34;

      for (let i = 0; i < s.particles.length; i++) {
        const p = s.particles[i];
        const dx = p.x - px;
        const dy = p.y - py;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < radius) {
          const force = (1 - dist / radius) * 16;
          const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.65;
          p.vx += Math.cos(angle) * force;
          p.vy += Math.sin(angle) * force;
        }
      }
    };

    if (host) {
      host.addEventListener('pointermove', onPointerMove, { passive: true });
      host.addEventListener('pointerleave', onPointerLeave, { passive: true });
      host.addEventListener('pointerdown', onPointerDown, { passive: true });
    }

    const renderFrame = (now) => {
      if (cancelled) return;
      rafId = requestAnimationFrame(renderFrame);

      const s = stateRef.current;
      if (!s.isVisible || !s.isTabActive || !s.width || !s.height) return;

      if (reducedMotion && !s.needsStaticRedraw) {
        return;
      }

      ctx.clearRect(0, 0, s.width, s.height);
      const time = now * 0.001;
      const starAlpha = s.starfieldAlpha;
      const conv = s.convergence;
      const scatter = s.scrollScatter;

      // 1. Render subtle cosmic starfield
      if (starAlpha > 0.01 && s.ambient.length) {
        const scatterFade = 1 - scatter * 0.65;
        ctx.fillStyle = '#e4e4e7';
        for (let i = 0; i < s.ambient.length; i++) {
          const a = s.ambient[i];
          if (!reducedMotion) {
            a.x += a.speedX;
            a.y += a.speedY;
            if (a.y < -4) a.y = s.height + 4;
            if (a.x < -4) a.x = s.width + 4;
            if (a.x > s.width + 4) a.x = -4;
          }
          const twinkle = reducedMotion
            ? 1
            : 0.65 + 0.35 * Math.sin(time * 1.4 + a.phase);
          ctx.globalAlpha = a.alpha * starAlpha * twinkle * scatterFade;
          ctx.fillRect(a.x, a.y, a.size, a.size);
        }
      }

      // 2. Render portrait particles when convergence or starfield active
      if ((conv > 0.005 || starAlpha > 0.05) && s.particles.length) {
        const ptr = s.pointer;
        const interactRadius = s.width < 768 ? 82 : 128;
        const interactRadiusSq = interactRadius * interactRadius;
        // Smoothly ease pointer influence in/out when entering or leaving the hero
        const targetInfluence = !reducedMotion && ptr.active && conv > 0.72 ? 1 : 0;
        ptr.influence += (targetInfluence - ptr.influence) * (targetInfluence > ptr.influence ? 0.14 : 0.08);
        const isInteractable = !reducedMotion && ptr.influence > 0.01 && conv > 0.72;
        const scatterFade = 1 - scatter * 0.88;
        const globalPresence = clamp(starAlpha * 0.38 + conv * 0.62, 0, 1);

        let lastShade = -1;

        for (let i = 0; i < s.particles.length; i++) {
          const p = s.particles[i];
          // Per-particle staggered convergence
          const localP =
            conv >= 0.999
              ? 1
              : clamp((conv - p.delay) / (1 - p.delay), 0, 1);
          // Smooth cubic ease out
          const eased = 1 - Math.pow(1 - localP, 3);

          // Spiral swirl offset during convergence
          const swirlFactor = (1 - eased) * p.swirl;
          const dxStart = p.sx - p.tx;
          const dyStart = p.sy - p.ty;
          const cosS = Math.cos(swirlFactor);
          const sinS = Math.sin(swirlFactor);
          const swirledX = p.tx + (dxStart * cosS - dyStart * sinS) * (1 - eased);
          const swirledY = p.ty + (dxStart * sinS + dyStart * cosS) * (1 - eased);

          // Gentle floating breathing once converged
          const floatScale = eased * (reducedMotion ? 0 : 1);
          const floatX = Math.sin(time * p.freq + p.phase) * p.amp * floatScale;
          const floatY = Math.cos(time * p.freq * 0.85 + p.phase) * p.amp * floatScale;

          const goalX = swirledX + floatX + p.scatterVx * scatter;
          const goalY = swirledY + floatY + p.scatterVy * scatter;
          let localReveal = 0;

          if (reducedMotion) {
            p.x = goalX;
            p.y = goalY;
          } else {
            // Spring towards goal
            const springK = conv > 0.95 ? 0.11 : 0.17;
            p.vx += (goalX - p.x) * springK;
            p.vy += (goalY - p.y) * springK;

            // Controlled understated pointer displacement + subtle local structure reveal
            if (isInteractable) {
              const mdx = p.x - ptr.x;
              const mdy = p.y - ptr.y;
              const distSq = mdx * mdx + mdy * mdy;
              if (distSq < interactRadiusSq && distSq > 0.1) {
                const dist = Math.sqrt(distSq);
                const strength = 1 - dist / interactRadius;
                localReveal = strength * ptr.influence;
                const push = strength * strength * 2.55 * ptr.influence;
                const nx = mdx / dist;
                const ny = mdy / dist;
                p.vx += nx * push + ptr.vx * strength * 0.08 * ptr.influence;
                p.vy += ny * push + ptr.vy * strength * 0.08 * ptr.influence;
              }
            }

            p.vx *= 0.80;
            p.vy *= 0.80;
            p.x += p.vx;
            p.y += p.vy;
          }

          const finalAlpha = clamp(
            (p.alpha + localReveal * 0.28) * globalPresence * scatterFade,
            0,
            1
          );
          if (finalAlpha <= 0.02) continue;

          const activeShade =
            localReveal > 0.05
              ? Math.min(15, p.shadeIdx + Math.round(localReveal * 3))
              : p.shadeIdx;

          if (activeShade !== lastShade) {
            ctx.fillStyle = SHADE_PALETTE[activeShade];
            lastShade = activeShade;
          }
          ctx.globalAlpha = finalAlpha;

          // Subtle crispness boost under cursor halo
          const sz = p.size * (0.62 + eased * 0.38) * (1 + localReveal * 0.12);
          ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
        }

        // Decay pointer velocity smoothly
        ptr.vx *= 0.85;
        ptr.vy *= 0.85;
      }

      ctx.globalAlpha = 1;
      s.needsStaticRedraw = false;
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      clearTimeout(resizeTimer);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (host) {
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('pointerleave', onPointerLeave);
        host.removeEventListener('pointerdown', onPointerDown);
      }
    };
  }, [imageSrc, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
    />
  );
});

export default ParticlePortrait;
