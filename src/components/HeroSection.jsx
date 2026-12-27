import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import ParticlePortrait from './ParticlePortrait';
import StickyPortalReveal from './ui/sticky-portal-reveal';
import { PROFILE } from '../data/portfolioData';
import './HeroSection.css';

const KINETIC_LETTERS = PROFILE.kineticName.split('');
const TARGET_TITLE = PROFILE.displayTitle; // "PORTFOLIO"
const EXCLAMATION_INDEX = KINETIC_LETTERS.indexOf('I');
// Visually balanced uppercase glyphs (excludes extra-wide M/W and ultra-narrow I)
const SCRAMBLE_GLYPHS = 'ABCDEFGHKLNOPRSTUVXYZ';
const PORTAL_IMAGE = {
  src: '/assets/portrait-left.png',
  alt: 'Monochrome portrait of B.V.S. Karthikeya',
};

export default function HeroSection({
  reducedMotion,
  navRef,
  onIntroComplete,
}) {
  const heroRef = useRef(null);
  const portraitRef = useRef(null);
  const glowRef = useRef(null);
  const dotRef = useRef(null);
  const kineticWrapRef = useRef(null);
  const kineticCharsRef = useRef([]);
  const morphWordRef = useRef(null);
  const heroTitleRef = useRef(null);
  const scrollHintRef = useRef(null);
  const timelineRef = useRef(null);

  const [introFinished, setIntroFinished] = useState(false);

  const introDone = reducedMotion || introFinished;
  const portalActive = introFinished && !reducedMotion;

  const getHeroTitleEl = useCallback(() => heroTitleRef.current, []);

  const handlePortalProgress = useCallback(
    (p) => {
      if (!portalActive) return;
      // Hide DOM PORTFOLIO immediately when the canvas portal takes over to prevent ghosting
      if (heroTitleRef.current) {
        heroTitleRef.current.style.opacity = p > 0.002 ? '0' : '1';
      }
      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = (0.62 * Math.max(0, 1 - p / 0.06)).toFixed(3);
      }
      portraitRef.current?.setScrollScatter(Math.min(1, p * 4.5));
    },
    [portalActive]
  );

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
    setIntroFinished(true);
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
        gsap.set(kineticWrapRef.current, { opacity: 0 });
        gsap.set(morphWordRef.current, { opacity: 0 });
        gsap.set(heroTitleRef.current, { opacity: 1, y: 0, scale: 1 });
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

      const iIdx = EXCLAMATION_INDEX >= 0 ? EXCLAMATION_INDEX : Math.floor(KINETIC_LETTERS.length / 2);
      const iCharEl = kineticCharsRef.current[iIdx];
      // Inner-to-outer order fanning outward from the exclamation 'I'
      const leftChars = kineticCharsRef.current.slice(0, iIdx).filter(Boolean).reverse();
      const rightChars = kineticCharsRef.current.slice(iIdx + 1).filter(Boolean);

      // Reset kinetic wrapper & 'I' before measuring so the solo '!' starts dead-center
      gsap.set(kineticWrapRef.current, { x: 0, y: 0, opacity: 1 });
      if (iCharEl) {
        gsap.set(iCharEl, {
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          transformOrigin: '50% 92%',
        });
      }

      const stageRect = kineticWrapRef.current.parentElement.getBoundingClientRect();
      const iRect = iCharEl
        ? iCharEl.getBoundingClientRect()
        : kineticWrapRef.current.getBoundingClientRect();
      const iOffsetX =
        iRect.left + iRect.width * 0.5 - (stageRect.left + stageRect.width * 0.5);

      gsap.set(glowRef.current, { opacity: 0, scale: 0.8 });
      gsap.set(kineticWrapRef.current, { opacity: 1, x: -iOffsetX });
      gsap.set(dotRef.current, {
        opacity: 0,
        y: -150,
        scaleX: 1,
        scaleY: 1,
        xPercent: -50,
      });
      if (iCharEl) {
        gsap.set(iCharEl, {
          opacity: 0,
          scaleX: 1,
          scaleY: 0.08,
          y: 16,
          rotation: 0,
          transformOrigin: '50% 92%',
        });
      }
      gsap.set(leftChars, {
        opacity: 0,
        scale: 0.72,
        x: 26,
        y: 8,
        rotation: -26,
        transformOrigin: '100% 60%',
      });
      gsap.set(rightChars, {
        opacity: 0,
        scale: 0.72,
        x: -26,
        y: 8,
        rotation: 26,
        transformOrigin: '0% 60%',
      });
      gsap.set(morphWordRef.current, { opacity: 0, scale: 1 });
      gsap.set(heroTitleRef.current, {
        opacity: 0,
        y: deltaY,
        scale: startScale,
      });
      if (navRef?.current) {
        gsap.set(navRef.current, { opacity: 0, y: -10 });
      }

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          setIntroFinished(true);
          onIntroComplete?.();
        },
      });
      tl.timeScale(0.8);
      timelineRef.current = tl;

      // 1. Central spotlight + glowing dot drop & physical squash/bounce (0.00 -> 0.54s)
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
            duration: 0.34,
            ease: 'power3.in',
          },
          0.04
        )
        .to(dotRef.current, {
          scaleX: 1.28,
          scaleY: 0.74,
          duration: 0.06,
          ease: 'power2.out',
        })
        .to(dotRef.current, {
          scaleX: 1,
          scaleY: 1,
          duration: 0.24,
          ease: 'elastic.out(1, 0.45)',
        });

      // 2. 'I' rises straight above the dot to form the centered exclamation '!' (0.46 -> 0.74s)
      if (iCharEl) {
        tl.to(
          iCharEl,
          {
            opacity: 1,
            scaleY: 1,
            y: 0,
            duration: 0.28,
            ease: 'power3.out',
          },
          0.46
        )
          // Brief anticipation, then LEFT swing flings out left half ("KARTH")
          .to(
            iCharEl,
            {
              rotation: 7,
              duration: 0.07,
              ease: 'power2.out',
            },
            0.74
          )
          .to(
            iCharEl,
            {
              rotation: -28,
              duration: 0.22,
              ease: 'power2.inOut',
            },
            0.81
          )
          // RIGHT swing flings out right half ("KEYA")
          .to(
            iCharEl,
            {
              rotation: 28,
              duration: 0.26,
              ease: 'power2.inOut',
            },
            1.08
          )
          // Snap upright back into its exact 'I' slot in "KARTHIKEYA"
          .to(
            iCharEl,
            {
              rotation: 0,
              duration: 0.3,
              ease: 'back.out(1.6)',
            },
            1.36
          );
      }

      // 3a. Left half ("KARTH") fans out leftward from '!' on the left swing (0.85 -> 1.28s)
      tl.to(
        leftChars,
        {
          opacity: 1,
          scale: 1,
          x: 0,
          y: 0,
          rotation: 0,
          duration: 0.36,
          ease: 'back.out(1.25)',
          stagger: 0.036,
        },
        0.85
      )
        // Glide wrapper smoothly from '!' centered to full "KARTHIKEYA" centered
        .to(
          kineticWrapRef.current,
          {
            x: 0,
            duration: 0.72,
            ease: 'power2.inOut',
          },
          0.85
        )
        // 3b. Right half ("KEYA") fans out rightward from '!' on the right swing (1.14 -> 1.56s)
        .to(
          rightChars,
          {
            opacity: 1,
            scale: 1,
            x: 0,
            y: 0,
            rotation: 0,
            duration: 0.36,
            ease: 'back.out(1.25)',
            stagger: 0.036,
          },
          1.14
        )
        // Hold the iconic 'KARTH!KEYA' beat briefly, then drop the dot cleanly before morph
        .to(
          dotRef.current,
          {
            y: 36,
            scale: 0.45,
            opacity: 0,
            duration: 0.24,
            ease: 'power3.in',
          },
          1.68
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

      // 6. Starfield fades in (3.12 -> 3.84s)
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
    }, heroEl);

    return () => {
      ctx.revert();
    };
  }, [reducedMotion, navRef, onIntroComplete]);

  return (
    <section
      id="home"
      ref={heroRef}
      className={`hero-section ${portalActive ? 'is-portal-armed' : ''}`}
    >
      <div className="hero-sticky-stage">
        {/* Ambient radial spotlight */}
        <div ref={glowRef} className="hero-ambient-glow" aria-hidden="true" />

        {/* Center Kinetic Intro Stage (z-index 15) */}
        <div className="intro-stage" aria-hidden="true">
          <div ref={kineticWrapRef} className="kinetic-word">
            {KINETIC_LETTERS.map((ch, idx) =>
              idx === EXCLAMATION_INDEX ? (
                <span key={`${ch}-${idx}`} className="kinetic-i-slot">
                  <span
                    ref={(el) => {
                      kineticCharsRef.current[idx] = el;
                    }}
                    className="kinetic-char kinetic-i-stem metallic-text"
                  >
                    {ch}
                  </span>
                  <span ref={dotRef} className="intro-dot" />
                </span>
              ) : (
                <span
                  key={`${ch}-${idx}`}
                  ref={(el) => {
                    kineticCharsRef.current[idx] = el;
                  }}
                  className="kinetic-char metallic-text"
                >
                  {ch}
                </span>
              )
            )}
          </div>

          <div ref={morphWordRef} className="kinetic-word morph-word metallic-text">
            {PROFILE.kineticName}
          </div>
        </div>

        {/* Layer 1 (z-index 8): Oversized PORTFOLIO display typography */}
        <div className="container hero-title-layer">
          <h1
            ref={heroTitleRef}
            className="hero-portfolio-title metallic-text"
          >
            {PROFILE.displayTitle}
          </h1>
        </div>

        {/* Layer 2 (z-index 10): Monochrome Interactive Particle Portrait */}
        <ParticlePortrait
          ref={portraitRef}
          imageSrc="/assets/portrait-right.png"
          reducedMotion={reducedMotion}
          className="hero-particle-canvas"
        />

        {/* Layer 3 (z-index 25): Scroll-linked Sticky Portal zooming through 'O' into KARTHIKEYA */}
        {!reducedMotion && (
          <StickyPortalReveal
            overlay
            active={portalActive}
            scrollTargetRef={heroRef}
            getAnchorEl={getHeroTitleEl}
            onProgress={handlePortalProgress}
            word={PROFILE.displayTitle}
            letter={1}
            weight={800}
            letterSpacing={-0.025}
            metallic
            ground="#000000"
            ink="#e4e4e7"
            image={PORTAL_IMAGE}
            hintText=""
          >
            <div className="portal-name-stage">
              <div className="container portal-name-inner">
                <h2 className="portal-name-title metallic-text spr-reveal-item">
                  {PROFILE.kineticName}
                </h2>
              </div>
            </div>
          </StickyPortalReveal>
        )}

        {/* Minimal Scroll cue shown once intro settles at PORTFOLIO */}
        {portalActive && (
          <p ref={scrollHintRef} className="hero-scroll-hint" aria-hidden="true">
            Scroll
          </p>
        )}

        {/* Skip Intro pill during playback */}
        {!introDone && !reducedMotion && (
          <button type="button" className="skip-intro-btn" onClick={skipIntro}>
            Skip Intro
          </button>
        )}
      </div>
    </section>
  );
}
