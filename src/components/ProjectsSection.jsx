import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Maximize2 } from 'lucide-react';
import { PROJECTS } from '../data/portfolioData';
import SpamDetectorDemo from './SpamDetectorDemo';
import PortfolioVisualMockup from './PortfolioVisualMockup';
import ProjectCaseStudyModal from './ProjectCaseStudyModal';
import './ProjectsSection.css';

gsap.registerPlugin(ScrollTrigger);

export default function ProjectsSection({ reducedMotion }) {
  const sectionRef = useRef(null);
  const [selectedStates, setSelectedStates] = useState({
    'email-spam-nlp': 'demo',
    'personal-portfolio': 'hero-frame',
  });
  const [modalProject, setModalProject] = useState(null);
  const lastTriggerRef = useRef(null);

  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.case-study-reveal', {
        opacity: 0,
        y: 20,
        duration: 0.55,
        stagger: 0.12,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 80%',
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [reducedMotion]);

  const setVisualState = (projectId, stateId) => {
    setSelectedStates((prev) => ({ ...prev, [projectId]: stateId }));
  };

  const openModal = (project, triggerEl) => {
    lastTriggerRef.current = triggerEl || null;
    setModalProject(project);
  };

  const closeModal = () => {
    setModalProject(null);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  };

  return (
    <section id="projects" ref={sectionRef} className="section-block projects-section">
      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="section-eyebrow">VISUAL CASE STUDIES</span>
            <h2 className="section-title metallic-text">Projects</h2>
          </div>
          <p className="projects-header-note">
            Select any visual state or open a focused full-screen case study.
            Interactive demos and UI mockups are clearly labeled.
          </p>
        </div>

        <div className="case-studies-stack">
          {PROJECTS.map((project, idx) => {
            const activeVisual =
              selectedStates[project.id] || project.visualStates[0].id;
            const isReversed = idx % 2 === 1;

            return (
              <article
                key={project.id}
                className={`case-study-row case-study-reveal ${
                  isReversed ? 'is-reversed' : ''
                }`}
              >
                <div className="case-visual-col">
                  <div
                    className="case-visual-tabs"
                    role="tablist"
                    aria-label={`${project.shortTitle} visual views`}
                  >
                    {project.visualStates.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        role="tab"
                        aria-selected={activeVisual === st.id}
                        className={`case-tab-btn ${
                          activeVisual === st.id ? 'is-active' : ''
                        }`}
                        onClick={() => setVisualState(project.id, st.id)}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <div className="case-visual-frame">
                    {project.visualType === 'spam-demo' ? (
                      <SpamDetectorDemo
                        mode={activeVisual}
                        reducedMotion={reducedMotion}
                        compact
                      />
                    ) : (
                      <PortfolioVisualMockup mode={activeVisual} />
                    )}
                  </div>
                </div>

                <div className="case-editorial-col">
                  <div className="case-meta-top">
                    <span className="project-number">{project.number}</span>
                    <span className="project-category">{project.category}</span>
                  </div>

                  <h3 className="case-title">{project.title}</h3>
                  <p className="case-summary">{project.summary}</p>

                  <div className="case-outcome-band" data-silk-anchor>
                    <strong className="case-outcome-value">{project.metric}</strong>
                    <span className="case-outcome-caption">
                      {project.metricCaption}
                    </span>
                  </div>

                  <div className="case-par-list">
                    <div className="case-par-row">
                      <span className="par-key">Problem</span>
                      <p>{project.narrative.problem}</p>
                    </div>
                    <div className="case-par-row">
                      <span className="par-key">Approach</span>
                      <p>{project.narrative.approach}</p>
                    </div>
                    <div className="case-par-row">
                      <span className="par-key">Result</span>
                      <p>{project.narrative.result}</p>
                    </div>
                  </div>

                  <div className="case-tradeoff-note">
                    <span className="par-key">{project.tradeoff.title}</span>
                    <p>{project.tradeoff.text}</p>
                  </div>

                  <ul className="project-stack" aria-label="Technologies used">
                    {project.stack.map((tech) => (
                      <li key={tech} className="project-stack-item">
                        {tech}
                      </li>
                    ))}
                  </ul>

                  <div className="case-actions">
                    <button
                      type="button"
                      className="case-inspect-btn"
                      onClick={(e) => openModal(project, e.currentTarget)}
                    >
                      <Maximize2 size={14} aria-hidden="true" />
                      <span>Open Case Study</span>
                    </button>

                    {project.demoUrl && (
                      <a
                        href={project.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pill-btn"
                      >
                        <span>Live Demo</span>
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {modalProject && (
        <ProjectCaseStudyModal
          project={modalProject}
          initialStateId={selectedStates[modalProject.id]}
          reducedMotion={reducedMotion}
          onClose={closeModal}
        />
      )}
    </section>
  );
}
