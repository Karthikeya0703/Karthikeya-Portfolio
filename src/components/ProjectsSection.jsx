import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronDown, Layers } from 'lucide-react';
import { PROJECTS } from '../data/portfolioData';
import './ProjectsSection.css';

gsap.registerPlugin(ScrollTrigger);

export default function ProjectsSection({ reducedMotion }) {
  const sectionRef = useRef(null);
  const [expandedId, setExpandedId] = useState(PROJECTS[0].id);

  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.project-card-reveal', {
        opacity: 0,
        y: 20,
        duration: 0.55,
        stagger: 0.1,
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

  const toggleProject = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="projects" ref={sectionRef} className="section-block projects-section">
      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="section-eyebrow">SELECTED WORK</span>
            <h2 className="section-title metallic-text">Projects</h2>
          </div>
          <p className="projects-header-note">
            Verified academic &amp; personal engineering work from my resume.
          </p>
        </div>

        <div className="projects-grid">
          {PROJECTS.map((project) => {
            const isOpen = expandedId === project.id;
            return (
              <article
                key={project.id}
                className={`project-card project-card-reveal ${isOpen ? 'is-open' : ''}`}
              >
                <div className="project-top">
                  <div className="project-top-left">
                    <span className="project-number">{project.number}</span>
                    <span className="project-category">{project.category}</span>
                  </div>
                  <span className="project-metric-badge">{project.metric}</span>
                </div>

                <h3 className="project-title">{project.title}</h3>
                <p className="project-summary">{project.summary}</p>

                <ul className="project-stack" aria-label="Technologies used">
                  {project.stack.map((tech) => (
                    <li key={tech} className="project-stack-item">
                      {tech}
                    </li>
                  ))}
                </ul>

                <div className="project-actions">
                  <button
                    type="button"
                    className="project-toggle-btn"
                    onClick={() => toggleProject(project.id)}
                    aria-expanded={isOpen}
                    aria-controls={`details-${project.id}`}
                  >
                    <Layers size={14} aria-hidden="true" />
                    <span>{isOpen ? 'Hide Architecture' : 'Inspect Architecture'}</span>
                    <ChevronDown
                      size={15}
                      className={`project-chevron ${isOpen ? 'is-rotated' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div
                  id={`details-${project.id}`}
                  className={`project-details-collapse ${isOpen ? 'is-open' : ''}`}
                >
                  <div className="project-details-inner">
                    <div className="pipeline-grid">
                      {project.pipelineSteps.map((node) => (
                        <div key={node.step} className="pipeline-node">
                          <span className="pipeline-step">{node.step}</span>
                          <span className="pipeline-label">{node.label}</span>
                          <p className="pipeline-detail">{node.detail}</p>
                        </div>
                      ))}
                    </div>

                    <ul className="project-highlights">
                      {project.highlights.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
