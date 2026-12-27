import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import SignalsStrip from './components/SignalsStrip';
import AboutSection from './components/AboutSection';
import SkillsSection from './components/SkillsSection';
import ProjectsSection from './components/ProjectsSection';
import ContactSection from './components/ContactSection';
import { NAV_ITEMS } from './data/portfolioData';

export default function App() {
  const navRef = useRef(null);
  const [introComplete, setIntroComplete] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const ids = NAV_ITEMS.map((n) => n.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (!elements.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-38% 0px -48% 0px',
        threshold: 0.01,
      }
    );

    elements.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const isIntroPlaying = !introComplete && !reducedMotion;

  useLayoutEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    if (isIntroPlaying) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [isIntroPlaying]);

  useEffect(() => {
    if (!isIntroPlaying) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [isIntroPlaying]);

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true);
  }, []);

  return (
    <div className={`app-shell ${isIntroPlaying ? 'is-intro-active' : ''}`}>
      <a href="#about" className="sr-only">
        Skip to main content
      </a>

      <Navbar
        navRef={navRef}
        activeSection={activeSection}
        introComplete={introComplete || reducedMotion}
      />

      <main>
        <HeroSection
          reducedMotion={reducedMotion}
          navRef={navRef}
          onIntroComplete={handleIntroComplete}
        />
        <SignalsStrip reducedMotion={reducedMotion} />
        <AboutSection reducedMotion={reducedMotion} />
        <SkillsSection reducedMotion={reducedMotion} />
        <ProjectsSection reducedMotion={reducedMotion} />
      </main>

      <ContactSection reducedMotion={reducedMotion} />
    </div>
  );
}
