import './PortfolioVisualMockup.css';

const LAYER_STACK = [
  { z: 'z-40', name: 'Fixed Navbar', desc: 'Minimal borderless bar, scroll backdrop blur' },
  { z: 'z-20', name: 'Foreground UI', desc: 'Subtitle, Contact CTA & bottom scrim for 4.5:1 legibility' },
  { z: 'z-10', name: 'Particle Canvas', desc: 'RGBA luminance sampling, pointer spring displacement' },
  { z: 'z-08', name: 'Display Heading', desc: 'Metallic PORTFOLIO wordmark woven behind highlights' },
  { z: 'z-01', name: 'Ambient Glow', desc: 'Subtle central radial spotlight on OLED #000000' },
];

const MOTION_BEATS = [
  { label: 'Dot Drop', range: '0.00–0.58s', width: '18%' },
  { label: 'Exclamation Whip', range: '0.52–1.08s', width: '24%', offset: '10%' },
  { label: 'KARTHIKEYA', range: '1.00–1.92s', width: '32%', offset: '22%' },
  { label: 'Scramble Morph', range: '2.00–3.00s', width: '30%', offset: '42%' },
  { label: 'Portrait Converge', range: '3.48–5.13s', width: '40%', offset: '60%' },
];

export default function PortfolioVisualMockup({ mode = 'hero-frame' }) {
  if (mode === 'layers') {
    return (
      <div className="pmock-shell">
        <div className="visual-topbar">
          <span className="visual-badge">ARCHITECTURE MOCKUP</span>
          <span className="visual-caption">Hero Z-Index Stacking &amp; Compositor Layers</span>
        </div>

        <div className="layer-stack-list">
          {LAYER_STACK.map((layer, idx) => (
            <div
              key={layer.z}
              className="layer-stack-item"
              style={{ marginLeft: `${idx * 10}px` }}
            >
              <span className="layer-z-badge">{layer.z}</span>
              <div>
                <strong className="layer-name">{layer.name}</strong>
                <p className="layer-desc">{layer.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'motion') {
    return (
      <div className="pmock-shell">
        <div className="visual-topbar">
          <span className="visual-badge">MOTION SPEC</span>
          <span className="visual-caption">GSAP Timeline @ 0.8× timeScale</span>
        </div>

        <div className="motion-tracks">
          {MOTION_BEATS.map((beat) => (
            <div key={beat.label} className="motion-track-row">
              <div className="motion-track-meta">
                <span>{beat.label}</span>
                <span className="motion-range">{beat.range}</span>
              </div>
              <div className="motion-bar-lane">
                <div
                  className="motion-bar-segment"
                  style={{
                    width: beat.width,
                    marginLeft: beat.offset || '0%',
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="curve-spec-row">
          <div className="curve-chip">
            <span>--ease-out</span>
            <code>cubic-bezier(0.23, 1, 0.32, 1)</code>
          </div>
          <div className="curve-chip">
            <span>--ease-drawer</span>
            <code>cubic-bezier(0.32, 0.72, 0, 1)</code>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pmock-shell">
      <div className="visual-topbar">
        <span className="visual-badge">UI MOCKUP</span>
        <span className="visual-caption">Schematic representation of Hero composition</span>
      </div>

      <div className="browser-mockup">
        <div className="browser-chrome">
          <span className="chrome-dot" />
          <span className="chrome-dot" />
          <span className="chrome-dot" />
          <span className="chrome-url">bvs-karthikeya / portfolio</span>
        </div>

        <div className="browser-viewport">
          <div className="mock-nav">
            <span>B.V.S. KARTHIKEYA</span>
            <div className="mock-nav-links">
              <span className="is-on">HOME</span>
              <span>ABOUT</span>
              <span>SKILLS</span>
              <span>PROJECTS</span>
              <span>CONTACT</span>
            </div>
          </div>

          <div className="mock-hero-stage">
            <div className="mock-dot-halo" aria-hidden="true" />
            <div className="mock-silhouette" aria-hidden="true" />
            <div className="mock-wordmark metallic-text">PORTFOLIO</div>
            <div className="mock-meta-row">
              <span>Software &amp; Data <em>Developer</em></span>
              <span className="mock-pill">Contact</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
