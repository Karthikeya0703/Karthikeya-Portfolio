import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SKILL_CATEGORIES } from '../data/portfolioData';
import './SkillsSection.css';

gsap.registerPlugin(ScrollTrigger);

export default function SkillsSection({ reducedMotion }) {
  const sectionRef = useRef(null);
  const [activeCategory, setActiveCategory] = useState('all');

  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.skill-row-reveal', {
        opacity: 0,
        y: 16,
        duration: 0.48,
        stagger: 0.07,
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

  const visibleCategories =
    activeCategory === 'all'
      ? SKILL_CATEGORIES
      : SKILL_CATEGORIES.filter((c) => c.id === activeCategory);

  return (
    <section id="skills" ref={sectionRef} className="section-block skills-section">
      <div className="container">
        <div className="section-header-row">
          <div>
            <span className="section-eyebrow">TECHNICAL STACK</span>
            <h2 className="section-title metallic-text">Skills</h2>
          </div>

          <div className="skills-filter-bar" role="tablist" aria-label="Filter skill categories">
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              className={`filter-pill ${activeCategory === 'all' ? 'is-active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              All
            </button>
            {SKILL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat.id}
                className={`filter-pill ${activeCategory === cat.id ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.title}
              </button>
            ))}
          </div>
        </div>

        <div className="skills-list">
          {visibleCategories.map((cat) => (
            <article key={cat.id} className="skill-row skill-row-reveal">
              <div className="skill-row-meta">
                <span className="skill-index">{cat.index}</span>
                <div>
                  <h3 className="skill-cat-title">{cat.title}</h3>
                  <p className="skill-cat-desc">{cat.description}</p>
                </div>
              </div>

              <ul className="skill-tags" aria-label={`${cat.title} technologies`}>
                {cat.items.map((item) => (
                  <li key={item} className="skill-tag">
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
