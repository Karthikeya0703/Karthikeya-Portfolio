import { useEffect, useRef, useState } from 'react';
import { Menu, RotateCcw, X } from 'lucide-react';
import { NAV_ITEMS, PROFILE } from '../data/portfolioData';
import './Navbar.css';

export default function Navbar({
  activeSection,
  introComplete,
  onReplayIntro,
  navRef,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header
      ref={navRef}
      className={`site-nav ${scrolled ? 'is-scrolled' : ''} ${
        introComplete ? 'is-ready' : ''
      }`}
    >
      <div className="container nav-inner">
        <a href="#home" className="nav-brand">
          {PROFILE.brandName}
        </a>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`nav-link ${activeSection === item.id ? 'is-active' : ''}`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="replay-btn"
            onClick={onReplayIntro}
            title="Replay intro animation"
            aria-label="Replay intro animation"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span className="replay-label">REPLAY</span>
          </button>

          <button
            type="button"
            ref={closeBtnRef}
            className="mobile-menu-btn"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <Menu size={20} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div
        id="mobile-drawer"
        className={`mobile-drawer ${mobileOpen ? 'is-open' : ''}`}
        aria-hidden={!mobileOpen}
      >
        <nav className="mobile-drawer-nav" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`mobile-nav-link ${
                activeSection === item.id ? 'is-active' : ''
              }`}
              tabIndex={mobileOpen ? 0 : -1}
              onClick={handleLinkClick}
            >
              <span>{item.label}</span>
              <span className="mobile-nav-dot" aria-hidden="true" />
            </a>
          ))}
          <button
            type="button"
            className="mobile-replay-btn"
            tabIndex={mobileOpen ? 0 : -1}
            onClick={() => {
              setMobileOpen(false);
              onReplayIntro();
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Replay Intro Sequence</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
