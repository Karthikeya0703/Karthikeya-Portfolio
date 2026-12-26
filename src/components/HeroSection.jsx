import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Sparkles } from 'lucide-react';
import ParticlePortrait from './ParticlePortrait';
import { PROFILE } from '../data/portfolioData';
import './HeroSection.css';

gsap.registerPlugin(ScrollTrigger);

const KINETIC_LETTERS = PROFILE.kineticName.split('');
const TARGET_TITLE = PROFILE.displayTitle; // "PORTFOLIO"
// Visually balanced uppercase glyphs (excludes extra-wide M/W and ultra-narrow I)
const SCRAMBLE_GLYPHS = 'ABCDEFGHKLNOPRSTUVXYZ';

export default function HeroSection({
  replayKey,
  reducedMotion,
  navRef,
  onIntroComplete,
}) {
  const heroRef = useRef(null);
  const portraitRef = useRef(null);
  const glowRef = useRef(null);
  const dotRef = useRef(null);
  const stemRef = useRef(null);
  const kineticWrapRef = useRef(null);
  const kineticCharsRef = useRef([]);
  const morphWordRef = useRef(null);
  const heroTitleRef = useRef(null);
  const subtitleRef = useRef(null);
  const contactClusterRef = useRef(null);
  const hintRef = useRef(null);
  const timelineRef = useRef(null);

  const [completedKey, setCompletedKey] = useState(-1);
  const [portraitMode, setPortraitMode] = useState('right');

  const introDone = reducedMotion || completedKey === replayKey;

  const skipIntro = () => {
    const tl = timelineRef.current;
    if (tl) {
      tl.progress(1);
    }
    portraitRef.current?.setStarfieldAlpha(1);
    portraitRef.current?.setConvergence(1);
    if (morphWordRef.current) {
      morphWordRef.current.textContent = TARGET_TITLE;
    }
    setCompletedKey(replayKey);
    onIntroComplete?.();
  };

  useLayoutEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    if (morphWordRef.current) {
      morphWordRef.current.textContent = reducedMotion
        ? TARGET_TITLE
        : PROFILE.kineticName;
    }
    portraitRef.current?.resetToIntro();

    const ctx = gsap.context(() => {
      if (reducedMotion) {
        gsap.set(glowRef.current, { opacity: 0.9, scale: 1 });
        gsap.set(dotRef.current, { opacity: 0 });
        gsap.set(stemRef.current, { opacity: 0 });
        gsap.set(kineticWrapRef.current, { opacity: 0 });
        gsap.set(morphWordRef.current, { opacity: 0 });
        gsap.set(heroTitleRef.current, { opacity: 1, y: 0, scale: 1 });
        gsap.set([subtitleRef.current, contactClusterRef.current, hintRef.current], {
          opacity: 1,
          y: 0,
        });
        if (navRef?.current) {
          gsap.set(navRef.current, { opacity: 1, y: 0 });
        }
        portraitRef.current?.setStarfieldAlpha(1);
        portraitRef.current?.setConvergence(1);
        onIntroComplete?.();
        return;
      }

      // Reset transforms before measuring so replays never inherit stale positions/scales
      gsap.set([morphWordRef.current, heroTitleRef.current], {
        x: 0,
        y: 0,
        scale: 1,
        transformOrigin: '50% 50%',
      });

      // Set morphWord to exact target string before measuring font-size & vertical handoff
      if (morphWordRef.current) {
        morphWordRef.current.textContent = TARGET_TITLE;
      }

      const morphRect = morphWordRef.current.getBoundingClientRect();
      const titleRect = heroTitleRef.current.getBoundingClientRect();
      const morphFontSize = parseFloat(getComputedStyle(morphWordRef.current).fontSize) || 1;
      const titleFontSize = parseFloat(getComputedStyle(heroTitleRef.current).fontSize) || 1;
      const deltaY =
        morphRect.top +
        morphRect.height * 0.5 -
        (titleRect.top + titleRect.height * 0.5);
      // Exact font-size ratio eliminates size jump at morphWord -> heroTitle handoff
      const startScale = morphFontSize / titleFontSize;

      if (morphWordRef.current) {
        morphWordRef.current.textContent = PROFILE.kineticName;
      }

      gsap.set(glowRef.current, { opacity: 0, scale: 0.8 });
      gsap.set(dotRef.current, {
        opacity: 0,
        y: -140,
        scaleX: 1,
        scaleY: 1,
        xPercent: -50,
        yPercent: -50,
      });
      gsap.set(stemRef.current, {
        opacity: 0,
        scaleY: 0.08,
        y: 20,
        rotation: 0,
        transformOrigin: '50% 100%',
        xPercent: -50,
      });
      gsap.set(kineticWrapRef.current, { opacity: 1 });
      gsap.set(kineticCharsRef.current, {
        opacity: 0,
        scale: 0.88,
        y: 16,
        rotation: (i) => (i % 2 === 0 ? -22 : 22),
      });
      gsap.set(morphWordRef.current, { opacity: 0, scale: 1 });
      gsap.set(heroTitleRef.current, {
        opacity: 0,
        y: deltaY,
        scale: startScale,
      });
      gsap.set([subtitleRef.current, contactClusterRef.current], {
        opacity: 0,
        y: 14,
      });
      gsap.set(hintRef.current, { opacity: 0, y: 8 });
      if (navRef?.current) {
        gsap.set(navRef.current, { opacity: 0, y: -10 });
      }

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          setCompletedKey(replayKey);
          onIntroComplete?.();
        },
      });
      tl.timeScale(0.8);
      timelineRef.current = tl;

      // 1. Central spotlight + glowing dot drop & physical squash/bounce (0.00 -> 0.58s)
      tl.to(
        glowRef.current,
        {
          opacity: 0.9,
          scale: 1,
          duration: 0.85,
          ease: 'power2.out',
        },
        0
      )
        .to(
          dotRef.current,
          {
            opacity: 1,
            y: 0,
            duration: 0.36,
            ease: 'power3.in',
          },
          0.05
        )
        .to(dotRef.current, {
          scaleX: 1.26,
          scaleY: 0.76,
          duration: 0.07,
          ease: 'power2.out',
        })
        .to(dotRef.current, {
          scaleX: 1,
          scaleY: 1,
          duration: 0.26,
          ease: 'elastic.out(1, 0.45)',
        });

      // 2. Exclamation stem rises above dot, leans & whips (0.52 -> 1.08s)
      tl.to(
        stemRef.current,
        {
          opacity: 1,
          scaleY: 1,
          y: 0,
          duration: 0.32,
          ease: 'power3.out',
        },
        0.52
      )
        .to(
          stemRef.current,
          {
            rotation: -15,
            duration: 0.15,
            ease: 'power2.out',
          },
          0.84
        )
        .to(
          stemRef.current,
          {
            rotation: 36,
            scaleY: 0.7,
            opacity: 0,
            duration: 0.22,
            ease: 'power3.inOut',
          },
          0.99
        );

      // 3. Kinetic name reveal ("KARTHIKEYA") with organic non-uniform stagger (1.00 -> 1.92s)
      tl.to(
        kineticCharsRef.current,
        {
          opacity: 1,
          scale: 1,
          y: 0,
          rotation: 0,
          duration: 0.44,
          ease: 'back.out(1.32)',
          stagger: {
            each: 0.038,
            ease: 'power1.out',
          },
        },
        1.0
      ).to(
        dotRef.current,
        {
          y: 42,
          scale: 0.55,
          opacity: 0,
          duration: 0.24,
          ease: 'power3.out',
        },
        1.28
      );

      // 4. Progressive left-to-right scramble morph: KARTHIKEYA -> PORTFOLIO (2.00 -> 3.00s)
      const morphDriver = { p: 0 };
      const sourceStr = PROFILE.kineticName;
      const targetStr = TARGET_TITLE;
      const maxLen = Math.max(sourceStr.length, targetStr.length);
      let lastRendered = sourceStr;

      tl.set(morphWordRef.current, { opacity: 1 }, 1.98)
        .set(kineticWrapRef.current, { opacity: 0 }, 1.98)
        .to(
          morphDriver,
          {
            p: 1,
            duration: 1.0,
            ease: 'power2.inOut',
            onUpdate: () => {
              const prog = morphDriver.p;
              // Keep target length steady after the trailing letter finishes fading out at p >= 0.86
              const currentLen = prog >= 0.86 ? targetStr.length : maxLen;
              let out = '';
              for (let i = 0; i < currentLen; i++) {
                const threshold = (i + 0.45) / maxLen;
                if (i >= targetStr.length) {
                  // Fade out trailing 10th character cleanly via glyph settle near the end
                  out += prog < 0.78 ? sourceStr[i] : '';
                } else if (prog >= threshold + 0.14) {
                  out += targetStr[i];
                } else if (prog >= threshold - 0.1) {
                  const glyphIdx = Math.floor(
                    (prog * 36 + i * 7) % SCRAMBLE_GLYPHS.length
                  );
                  out += SCRAMBLE_GLYPHS[glyphIdx];
                } else {
                  out += sourceStr[i] || targetStr[i];
                }
              }
              if (out !== lastRendered && morphWordRef.current) {
                morphWordRef.current.textContent = out;
                lastRendered = out;
              }
            },
            onComplete: () => {
              if (morphWordRef.current) {
                morphWordRef.current.textContent = TARGET_TITLE;
                lastRendered = TARGET_TITLE;
              }
            },
          },
          2.0
        );

      // 5. Pixel-matched handoff into giant hero PORTFOLIO heading settling to baseline (3.02 -> 3.72s)
      tl.set(morphWordRef.current, { opacity: 0 }, 3.02)
        .set(heroTitleRef.current, { opacity: 1 }, 3.02)
        .to(
          heroTitleRef.current,
          {
            y: 0,
            scale: 1,
            duration: 0.7,
            ease: 'power3.inOut',
          },
          3.02
        );

      // 6. Starfield fades in + Subtitle & Contact button reveal (3.12 -> 3.90s)
      const canvasDriver = { star: 0, conv: 0 };
      tl.to(
        canvasDriver,
        {
          star: 1,
          duration: 0.72,
          ease: 'power2.out',
          onUpdate: () => {
            portraitRef.current?.setStarfieldAlpha(canvasDriver.star);
          },
        },
        3.12
      )
        .to(
          subtitleRef.current,
          {
            opacity: 1,
            y: 0,
            duration: 0.44,
            ease: 'power3.out',
          },
          3.38
        )
        .to(
          contactClusterRef.current,
          {
            opacity: 1,
            y: 0,
            duration: 0.44,
            ease: 'power3.out',
          },
          3.46
        );

      // 7. Cosmic particle portrait convergence + Navbar reveal (3.48 -> 5.13s)
      tl.to(
        canvasDriver,
        {
          conv: 1,
          duration: 1.65,
          ease: 'power3.inOut',
          onUpdate: () => {
            portraitRef.current?.setConvergence(canvasDriver.conv);
          },
        },
        3.48
      );

      if (navRef?.current) {
        tl.to(
          navRef.current,
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: 'power3.out',
          },
          3.75
        );
      }

      tl.to(
        hintRef.current,
        {
          opacity: 1,
          y: 0,
          duration: 0.48,
          ease: 'power2.out',
        },
        4.75
      );

      // Scroll-linked portrait scatter as user scrolls down to About Me
      ScrollTrigger.create({
        trigger: heroEl,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          portraitRef.current?.setScrollScatter(self.progress);
        },
      });
    }, heroEl);

    return () => {
      ctx.revert();
    };
  }, [replayKey, reducedMotion, navRef, onIntroComplete]);

  return (
    <section id="home" ref={heroRef} className="hero-section">
      {/* Ambient radial spotlight */}
      <div ref={glowRef} className="hero-ambient-glow" aria-hidden="true" />

      {/* Center Kinetic Intro Stage (z-index 15) */}
      <div className="intro-stage" aria-hidden="true">
        <div ref={dotRef} className="intro-dot" />
        <div ref={stemRef} className="intro-stem" />

        <div ref={kineticWrapRef} className="kinetic-word">
          {KINETIC_LETTERS.map((ch, idx) => (
            <span
              key={`${ch}-${idx}`}
              ref={(el) => {
                kineticCharsRef.current[idx] = el;
              }}
              className="kinetic-char metallic-text"
            >
              {ch}
            </span>
          ))}
        </div>

        <div ref={morphWordRef} className="kinetic-word morph-word metallic-text">
          {PROFILE.kineticName}
        </div>
      </div>

      {/* Layer 1 (z-index 8): Oversized PORTFOLIO display typography */}
      <div className="container hero-title-layer">
        <h1 ref={heroTitleRef} className="hero-portfolio-title metallic-text">
          {PROFILE.displayTitle}
        </h1>
      </div>

      {/* Layer 2 (z-index 10): Monochrome Interactive Particle Portrait */}
      <ParticlePortrait
        ref={portraitRef}
        imageSrc={
          portraitMode === 'right'
            ? '/assets/portrait-right.png'
            : '/assets/portrait-left.png'
        }
        reducedMotion={reducedMotion}
        className="hero-particle-canvas"
      />

      {/* Layer 3 (z-index 20): Interactive Identity Subtitle, CTA & Bottom Bar */}
      <div className="container hero-ui-layer">
        <div className="hero-meta-row">
          <div ref={subtitleRef} className="hero-subtitle-group">
            <p className="hero-role">
              <span className="hero-role-strong">{PROFILE.roleLead}</span>{' '}
              <em className="hero-role-italic">{PROFILE.roleAccent}</em>
            </p>
            <p className="hero-submeta">
              VIT-AP · CSE (Data Analytics) · CGPA {PROFILE.cgpa}
            </p>
          </div>

          <div ref={contactClusterRef} className="hero-cta-group">
            <a
              href="#projects"
              className="icon-circle-btn"
              aria-label="Jump to selected projects"
              title="View Projects"
            >
              <ArrowUpRight size={17} aria-hidden="true" />
            </a>
            <a href="#contact" className="pill-btn">
              Contact
            </a>
          </div>
        </div>
      </div>

      {/* Skip Intro pill during playback */}
      {!introDone && !reducedMotion && (
        <button type="button" className="skip-intro-btn" onClick={skipIntro}>
          Skip Intro
        </button>
      )}

      {/* Subtle bottom controls & interaction hint */}
      <div ref={hintRef} className="container hero-bottom-bar">
        <div className="hero-interaction-hint">
          <Sparkles size={13} aria-hidden="true" />
          <span>Move cursor across portrait · Click to pulse</span>
        </div>

        <div className="hero-bottom-actions">
          <button
            type="button"
            className="portrait-angle-btn"
            onClick={() =>
              setPortraitMode((prev) => (prev === 'right' ? 'left' : 'right'))
            }
            title="Switch portrait angle"
          >
            Angle: {portraitMode === 'right' ? '01' : '02'}
          </button>

          <a href="#about" className="scroll-cue" aria-label="Scroll to About section">
            <span>SCROLL</span>
            <ArrowDown size={13} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
