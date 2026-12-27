import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import SpamDetectorDemo from './SpamDetectorDemo';
import PortfolioVisualMockup from './PortfolioVisualMockup';
import './ProjectCaseStudyModal.css';

export default function ProjectCaseStudyModal({
  project,
  initialStateId,
  reducedMotion,
  onClose,
}) {
  const closeBtnRef = useRef(null);
  const closeTimerRef = useRef(null);
  const [isClosing, setIsClosing] = useState(false);
  const [isEntered, setIsEntered] = useState(reducedMotion);
  const [activeState, setActiveState] = useState(
    initialStateId || project?.visualStates?.[0]?.id || 'demo'
  );

  const requestClose = useCallback(() => {
    if (reducedMotion) {
      onClose();
      return;
    }
    if (isClosing) return;
    setIsClosing(true);
    closeTimerRef.current = setTimeout(() => {
      onClose();
    }, 180);
  }, [isClosing, onClose, reducedMotion]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const rafId = reducedMotion
      ? 0
      : requestAnimationFrame(() => setIsEntered(true));

    const onKeyDown = (e) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(closeTimerRef.current);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [reducedMotion, requestClose]);

  if (!project) return null;

  const modalState = isClosing ? 'closing' : isEntered ? 'open' : 'starting';

  return (
    <div
      className="case-modal-backdrop"
      data-state={modalState}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className="case-modal-panel" data-state={modalState}>
        <div className="case-modal-header">
          <div className="case-modal-meta">
            <span className="project-number">{project.number}</span>
            <span className="project-category">{project.category}</span>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="icon-circle-btn"
            onClick={requestClose}
            aria-label="Close case study"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="case-modal-body">
          <div className="case-modal-title-row">
            <div>
              <h3 id="case-modal-title" className="case-modal-title metallic-text">
                {project.title}
              </h3>
              <p className="case-modal-summary">{project.summary}</p>
            </div>
            <div className="case-modal-metric-box">
              <strong className="case-modal-metric">{project.metric}</strong>
              <span className="case-modal-metric-cap">{project.metricCaption}</span>
            </div>
          </div>

          <div className="visual-state-tabs" role="tablist" aria-label="Case study visual views">
            {project.visualStates.map((st) => (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={activeState === st.id}
                className={`state-tab-btn ${activeState === st.id ? 'is-active' : ''}`}
                onClick={() => setActiveState(st.id)}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="case-modal-visual">
            {project.visualType === 'spam-demo' ? (
              <SpamDetectorDemo
                mode={activeState}
                reducedMotion={reducedMotion}
              />
            ) : (
              <PortfolioVisualMockup mode={activeState} />
            )}
          </div>

          <div className="case-narrative-grid">
            <div className="narrative-card">
              <span className="narrative-label">01 · Problem</span>
              <p>{project.narrative.problem}</p>
            </div>
            <div className="narrative-card">
              <span className="narrative-label">02 · Approach</span>
              <p>{project.narrative.approach}</p>
            </div>
            <div className="narrative-card">
              <span className="narrative-label">03 · Result</span>
              <p>{project.narrative.result}</p>
            </div>
          </div>

          <div className="case-modal-footer-grid">
            <div className="tradeoff-panel">
              <span className="narrative-label">{project.tradeoff.title}</span>
              <p>{project.tradeoff.text}</p>
            </div>

            <div className="case-highlights-panel">
              <span className="narrative-label">Implementation Highlights</span>
              <ul>
                {project.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="case-modal-bottom-bar">
            <ul className="project-stack" aria-label="Project technologies">
              {project.stack.map((tech) => (
                <li key={tech} className="project-stack-item">
                  {tech}
                </li>
              ))}
            </ul>

            {project.demoUrl ? (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn"
              >
                <span>Live Demo</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            ) : (
              <button type="button" className="pill-btn" onClick={requestClose}>
                Back to Portfolio
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
