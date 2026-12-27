import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SIGNALS } from '../data/portfolioData';
import './SignalsStrip.css';

gsap.registerPlugin(ScrollTrigger);

export default function SignalsStrip({ reducedMotion }) {
  const stripRef = useRef(null);

  useLayoutEffect(() => {
    const el = stripRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.signal-item', {
        opacity: 0,
        y: 12,
        duration: 0.42,
        stagger: {
          each: 0.055,
          ease: 'power1.out',
        },
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="signals"
      ref={stripRef}
      className="signals-strip"
      aria-label="Key academic and engineering signals"
    >
      <div className="container signals-grid">
        {SIGNALS.map((signal, idx) => (
          <div key={signal.label} className="signal-item" data-silk-anchor>
            <span className="signal-index">0{idx + 1}</span>
            <div className="signal-copy">
              <strong className="signal-value">{signal.value}</strong>
              <span className="signal-label">{signal.label}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
