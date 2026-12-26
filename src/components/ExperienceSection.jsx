import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Award, GraduationCap } from 'lucide-react';
import { CERTIFICATIONS, EDUCATION } from '../data/portfolioData';
import './ExperienceSection.css';

gsap.registerPlugin(ScrollTrigger);

export default function ExperienceSection({ reducedMotion }) {
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.exp-reveal', {
        opacity: 0,
        y: 16,
        duration: 0.5,
        stagger: 0.08,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 82%',
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section id="experience" ref={sectionRef} className="section-block experience-section">
      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="section-eyebrow">EDUCATION &amp; ACHIEVEMENTS</span>
            <h2 className="section-title metallic-text">Credentials</h2>
          </div>
          <p className="projects-header-note">
            Academic foundation and verified technical certifications.
          </p>
        </div>

        <div className="credentials-grid">
          <div className="credentials-col exp-reveal">
            <div className="credentials-col-head">
              <GraduationCap size={16} aria-hidden="true" />
              <h3>Education</h3>
            </div>

            <div className="edu-timeline">
              {EDUCATION.map((edu) => (
                <article key={edu.institution} className="edu-item">
                  <div className="edu-meta-top">
                    <span className="edu-period">{edu.period}</span>
                    <span className="edu-score">{edu.score}</span>
                  </div>
                  <h4 className="edu-institution">{edu.institution}</h4>
                  <p className="edu-degree">{edu.credential}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="credentials-col exp-reveal">
            <div className="credentials-col-head">
              <Award size={16} aria-hidden="true" />
              <h3>Certifications</h3>
            </div>

            <div className="cert-list">
              {CERTIFICATIONS.map((cert) => (
                <article key={cert.title} className="cert-item">
                  <div className="cert-top">
                    <span className="cert-issuer">{cert.issuer}</span>
                    <span className="cert-tag">{cert.tag}</span>
                  </div>
                  <h4 className="cert-title">{cert.title}</h4>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
