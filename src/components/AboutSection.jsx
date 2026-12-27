import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MapPin, GraduationCap } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import './AboutSection.css';

gsap.registerPlugin(ScrollTrigger);

export default function AboutSection({ reducedMotion }) {
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.about-reveal', {
        opacity: 0,
        y: 18,
        duration: 0.55,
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
    <section id="about" ref={sectionRef} className="section-block about-section">
      <div className="container about-grid">
        <div className="about-left about-reveal">
          <span className="section-eyebrow">ABOUT ME</span>
          <h2 className="about-display-heading metallic-text" data-silk-anchor>Intro</h2>
          <div className="about-quick-facts">
            <div className="about-fact">
              <GraduationCap size={15} aria-hidden="true" />
              <span>{PROFILE.institution} · {PROFILE.gradYears}</span>
            </div>
            <div className="about-fact">
              <MapPin size={15} aria-hidden="true" />
              <span>{PROFILE.location}</span>
            </div>
          </div>
        </div>

        <div className="about-card about-reveal" data-silk-anchor>
          <p className="about-lead-copy">
            Hey, I&apos;m <strong className="text-bright">B.V.S. Karthikeya</strong>.
            A third-year Computer Science undergraduate at{' '}
            <strong className="text-bright">VIT-AP</strong> specializing in{' '}
            <strong className="text-bright">Data Analytics</strong>, holding a{' '}
            <strong className="text-bright">8.72 / 10 CGPA</strong>.
          </p>
          <p className="about-body-copy">
            With strong foundations in <strong className="text-bright">Java</strong>,{' '}
            <strong className="text-bright">Data Structures &amp; Algorithms</strong>, and{' '}
            <strong className="text-bright">Object-Oriented Programming</strong>, I build
            dependable software systems and applied machine learning pipelines.
            Currently seeking software engineering and data analytics{' '}
            <strong className="text-bright">internship opportunities</strong> to
            contribute to real-world products while sharpening my craft.
          </p>

          <div className="about-metrics-row">
            <div className="about-metric">
              <span className="about-metric-value">8.72</span>
              <span className="about-metric-label">B.Tech CGPA</span>
            </div>
            <div className="about-metric">
              <span className="about-metric-value">SE 21</span>
              <span className="about-metric-label">Oracle Java Pro</span>
            </div>
            <div className="about-metric">
              <span className="about-metric-value">~98%</span>
              <span className="about-metric-label">NLP Spam Accuracy</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
