import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowUpRight,
  Check,
  Copy,
  FileDown,
  Globe,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import './ContactSection.css';

gsap.registerPlugin(ScrollTrigger);

const CURRENT_YEAR = new Date().getFullYear();

export default function ContactSection({ reducedMotion }) {
  const sectionRef = useRef(null);
  const [copiedField, setCopiedField] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [formError, setFormError] = useState('');
  const [formStatus, setFormStatus] = useState('');

  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.contact-reveal', {
        opacity: 0,
        y: 18,
        duration: 0.55,
        stagger: {
          each: 0.075,
          ease: 'power1.out',
        },
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 84%',
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [reducedMotion]);

  const copyValue = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => {
        setCopiedField((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      setCopiedField(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedMessage = formData.message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setFormError('Please fill in your name, email address, and message.');
      setFormStatus('');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      setFormStatus('');
      return;
    }

    setFormError('');
    const subject = encodeURIComponent(`Portfolio Inquiry from ${trimmedName}`);
    const body = encodeURIComponent(
      `Name: ${trimmedName}\nEmail: ${trimmedEmail}\n\n${trimmedMessage}`
    );
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
    setFormStatus(
      `Opening your mail client to compose a message to ${PROFILE.email}.`
    );
  };

  return (
    <footer id="contact" ref={sectionRef} className="section-block contact-scene">
      <div className="contact-scene-glow" aria-hidden="true" />

      <div className="container contact-scene-inner">
        <div className="contact-hero-block contact-reveal">
          <div className="availability-pill">
            <span className="availability-dot" aria-hidden="true" />
            <span>{PROFILE.availability}</span>
          </div>

          <h2
            className="contact-cinematic-heading metallic-text"
            data-silk-anchor
          >
            LET&apos;S BUILD SOMETHING MEANINGFUL.
          </h2>

          <p className="contact-cinematic-sub">
            I&apos;m interested in building thoughtful software, intelligent systems,
            and experiences that solve real problems.
          </p>
        </div>

        <div className="contact-grid">
          <div className="contact-left contact-reveal">
            <div className="contact-channels">
              <div className="contact-channel-row">
                <a href={`mailto:${PROFILE.email}`} className="channel-main">
                  <Mail size={16} aria-hidden="true" />
                  <span>{PROFILE.email}</span>
                </a>
                <button
                  type="button"
                  className="copy-mini-btn"
                  onClick={() => copyValue('email', PROFILE.email)}
                  aria-label="Copy email address"
                >
                  {copiedField === 'email' ? (
                    <>
                      <Check size={13} aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="contact-channel-row">
                <a href="tel:+919949155546" className="channel-main">
                  <Phone size={16} aria-hidden="true" />
                  <span>{PROFILE.phone}</span>
                </a>
                <button
                  type="button"
                  className="copy-mini-btn"
                  onClick={() => copyValue('phone', PROFILE.phone)}
                  aria-label="Copy phone number"
                >
                  {copiedField === 'phone' ? (
                    <>
                      <Check size={13} aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="contact-channel-row is-static">
                <div className="channel-main">
                  <MapPin size={16} aria-hidden="true" />
                  <span>{PROFILE.location}</span>
                </div>
              </div>
            </div>

            {(PROFILE.linkedinUrl || PROFILE.resumeUrl) && (
              <div className="professional-links-row">
                {PROFILE.linkedinUrl && (
                  <a
                    href={PROFILE.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pill-btn"
                  >
                    <Globe size={15} aria-hidden="true" />
                    <span>LinkedIn</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                )}
                {PROFILE.resumeUrl && (
                  <a
                    href={PROFILE.resumeUrl}
                    download
                    className="pill-btn"
                  >
                    <FileDown size={15} aria-hidden="true" />
                    <span>Download Resume</span>
                  </a>
                )}
              </div>
            )}
          </div>

          <form
            className="contact-form contact-reveal"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="form-field">
              <label htmlFor="contact-name">Your Name</label>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Recruiter or collaborator name"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-email">Email Address</label>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-message">Message</label>
              <textarea
                id="contact-message"
                name="message"
                rows={4}
                placeholder="Internship role, project idea, or direct note..."
                value={formData.message}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, message: e.target.value }))
                }
              />
            </div>

            {formError && (
              <p className="form-feedback is-error" role="alert">
                {formError}
              </p>
            )}
            {formStatus && (
              <p className="form-feedback is-success" role="status">
                {formStatus}
              </p>
            )}

            <button type="submit" className="submit-btn">
              <Send size={15} aria-hidden="true" />
              <span>Compose Email</span>
            </button>
          </form>
        </div>

        <div className="site-footer-bar">
          <p className="footer-copy">
            &copy; {CURRENT_YEAR} {PROFILE.brandName}. Crafted with React,
            GSAP &amp; HTML Canvas.
          </p>
          <div className="footer-actions">
            <a href="#home" className="footer-link-btn">
              <span>Top</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
