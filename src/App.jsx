import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import AboutSection from './components/AboutSection';
import SkillsSection from './components/SkillsSection';
import ProjectsSection from './components/ProjectsSection';
import ExperienceSection from './components/ExperienceSection';
import ContactSection from './components/ContactSection';
import { NAV_ITEMS } from './data/portfolioData';

export default function App() {
  const navRef = useRef(null);
  const [replayKey, setReplayKey] = useState(0);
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

  const handleReplayIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    setIntroComplete(false);
    setReplayKey((prev) => prev + 1);
  }, [reducedMotion]);

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true);
  }, []);

  return (
    <div className="app-shell">
      <a href="#about" className="sr-only">
        Skip to main content
      </a>

      <Navbar
        navRef={navRef}
        activeSection={activeSection}
        introComplete={introComplete || reducedMotion}
        onReplayIntro={handleReplayIntro}
      />

      <main>
        <HeroSection
          replayKey={replayKey}
          reducedMotion={reducedMotion}
          navRef={navRef}
          onIntroComplete={handleIntroComplete}
        />
        <AboutSection reducedMotion={reducedMotion} />
        <SkillsSection reducedMotion={reducedMotion} />
        <ProjectsSection reducedMotion={reducedMotion} />
        <ExperienceSection reducedMotion={reducedMotion} />
      </main>

      <ContactSection
        reducedMotion={reducedMotion}
        onReplayIntro={handleReplayIntro}
      />
    </div>
  );
}
