import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Play, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import './SpamDetectorDemo.css';

// Illustrative client-side keyword heuristic weights (NOT a trained ML model)
const SPAM_SIGNALS = {
  urgent: 2.2,
  winner: 2.6,
  congratulations: 2.1,
  free: 1.5,
  claim: 2.3,
  prize: 2.5,
  lottery: 2.8,
  verify: 1.9,
  suspended: 2.6,
  password: 2.1,
  click: 1.7,
  bank: 1.8,
  limited: 1.5,
  offer: 1.4,
  bonus: 1.9,
  cash: 2.2,
  guaranteed: 2.0,
  immediately: 2.0,
  account: 1.2,
  bitcoin: 2.3,
  reward: 1.8,
  act: 1.3,
  exclusive: 1.4,
  wire: 2.4,
};

const SAMPLES = [
  {
    id: 'spam',
    label: 'Spam Sample',
    text: 'URGENT! Congratulations winner — claim your FREE cash prize immediately. Click now to verify your bank account before this limited offer expires.',
  },
  {
    id: 'promo',
    label: 'Promo Signal',
    text: 'Exclusive limited offer: enjoy a free weekend bonus on your account when you register today. Unsubscribe anytime.',
  },
  {
    id: 'ham',
    label: 'Legitimate Email',
    text: 'Hi Karthikeya, please find the updated project schedule for our data analytics lab review tomorrow at 10 AM. Let me know if the slides look good.',
  },
];

const PIPELINE_STAGES = [
  { id: 'tokenize', step: '01', label: 'Tokenize' },
  { id: 'extract', step: '02', label: 'Extract' },
  { id: 'classify', step: '03', label: 'Score' },
  { id: 'predict', step: '04', label: 'Predict' },
];

function analyzeTextHeuristic(rawText) {
  const tokens = rawText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const uniqueCounts = {};
  let score = 0;
  const matched = [];

  for (const tok of tokens) {
    uniqueCounts[tok] = (uniqueCounts[tok] || 0) + 1;
    if (SPAM_SIGNALS[tok]) {
      score += SPAM_SIGNALS[tok];
      if (!matched.includes(tok)) matched.push(tok);
    }
  }

  // Normalize signal index strictly as illustrative heuristic intensity (0-100)
  const signalIndex = Math.min(100, Math.round((score / 7.5) * 100));
  const isSpam = score >= 4.0;

  return {
    tokens,
    uniqueCount: Object.keys(uniqueCounts).length,
    matched,
    score: Number(score.toFixed(1)),
    signalIndex,
    label: isSpam ? 'Spam' : 'Not Spam',
  };
}

export default function SpamDetectorDemo({
  mode = 'demo',
  reducedMotion = false,
  compact = false,
}) {
  const [inputText, setInputText] = useState(SAMPLES[0].text);
  const [activeStage, setActiveStage] = useState(3);
  const [result, setResult] = useState(() => analyzeTextHeuristic(SAMPLES[0].text));
  const [isRunning, setIsRunning] = useState(false);
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const runClassification = (textToRun) => {
    clearTimers();
    const computed = analyzeTextHeuristic(textToRun);

    if (reducedMotion) {
      setResult(computed);
      setActiveStage(3);
      setIsRunning(false);
      return;
    }

    setIsRunning(true);
    setActiveStage(0);

    const delays = [140, 290, 440];
    delays.forEach((ms, idx) => {
      const t = setTimeout(() => {
        setActiveStage(idx + 1);
        if (idx === delays.length - 1) {
          setResult(computed);
          setIsRunning(false);
        }
      }, ms);
      timersRef.current.push(t);
    });
  };

  const handleSampleClick = (sample) => {
    setInputText(sample.text);
    runClassification(sample.text);
  };

  const handleReset = () => {
    clearTimers();
    setInputText('');
    setResult(null);
    setActiveStage(-1);
    setIsRunning(false);
  };

  const visibleTokens = useMemo(() => {
    if (!result) return [];
    return result.tokens.slice(0, compact ? 16 : 26);
  }, [result, compact]);

  if (mode === 'pipeline') {
    return (
      <div className="spam-visual-shell">
        <div className="visual-topbar">
          <span className="visual-badge">ARCHITECTURE DIAGRAM</span>
          <span className="visual-caption">Multinomial Naive Bayes + CountVectorizer</span>
        </div>

        <div className="nlp-pipeline-diagram">
          {[
            {
              num: '01',
              name: 'Tokenization',
              desc: 'Pandas cleanup, missing-value handling, lowercase split & binary target encoding.',
              sample: '"free cash prize" → ["free", "cash", "prize"]',
            },
            {
              num: '02',
              name: 'Feature Extraction',
              desc: 'CountVectorizer builds a sparse token-frequency matrix over the training vocabulary.',
              sample: 'sparse matrix [n_samples × n_vocab]',
            },
            {
              num: '03',
              name: 'Classification',
              desc: 'Multinomial Naive Bayes estimates class likelihoods per token frequency distribution.',
              sample: 'P(Spam | X) vs P(Not Spam | X)',
            },
            {
              num: '04',
              name: 'Prediction',
              desc: 'Binary label output evaluated with confusion matrix, precision, recall & F1-score.',
              sample: 'Output: Spam / Not Spam (~98% reported)',
            },
          ].map((node, i) => (
            <div key={node.num} className="nlp-arch-node">
              <div className="nlp-arch-head">
                <span className="nlp-arch-num">{node.num}</span>
                <strong className="nlp-arch-name">{node.name}</strong>
              </div>
              <p className="nlp-arch-desc">{node.desc}</p>
              <code className="nlp-arch-code">{node.sample}</code>
              {i < 3 && (
                <ArrowRight size={14} className="nlp-arch-arrow" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'metrics') {
    return (
      <div className="spam-visual-shell">
        <div className="visual-topbar">
          <span className="visual-badge">VERIFIED EVALUATION SUMMARY</span>
          <span className="visual-caption">Source: Resume Project Specification</span>
        </div>

        <div className="metrics-view-grid">
          <div className="metric-hero-tile">
            <span className="metric-hero-label">Reported Classification Accuracy</span>
            <strong className="metric-hero-number metallic-text">~98%</strong>
            <div className="metric-bar-track" aria-hidden="true">
              <div
                className="metric-bar-fill"
                style={{ transform: 'scaleX(0.98)' }}
              />
            </div>
            <p className="metric-hero-note">
              Evaluated using Scikit-learn confusion matrix and classification report
              (precision, recall, F1-score).
            </p>
          </div>

          <div className="matrix-note-tile">
            <span className="matrix-note-title">Confusion Matrix Status</span>
            <div className="matrix-placeholder" aria-label="Confusion matrix structure without fabricated counts">
              <div className="matrix-cell">
                <span>TN</span>
                <small>Legit → Legit</small>
              </div>
              <div className="matrix-cell">
                <span>FP</span>
                <small>Legit → Spam</small>
              </div>
              <div className="matrix-cell">
                <span>FN</span>
                <small>Spam → Legit</small>
              </div>
              <div className="matrix-cell is-accent">
                <span>TP</span>
                <small>Spam → Spam</small>
              </div>
            </div>
            <p className="matrix-disclaimer">
              Raw TP/FP/TN/FN test counts are not stored in this repository, so exact
              cell numbers are intentionally omitted rather than fabricated.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`spam-visual-shell ${compact ? 'is-compact' : ''}`}>
      <div className="visual-topbar">
        <span className="visual-badge">ILLUSTRATIVE DEMO</span>
        <span className="visual-caption">Client-side keyword heuristic (not live Python model)</span>
      </div>

      <div className="spam-samples-row">
        {SAMPLES.map((sample) => (
          <button
            key={sample.id}
            type="button"
            className={`spam-sample-btn ${inputText === sample.text ? 'is-active' : ''}`}
            onClick={() => handleSampleClick(sample)}
          >
            {sample.label}
          </button>
        ))}
      </div>

      <label htmlFor={compact ? 'spam-input-card' : 'spam-input-modal'} className="sr-only">
        Email or message text to test in illustrative spam classifier demo
      </label>
      <textarea
        id={compact ? 'spam-input-card' : 'spam-input-modal'}
        className="spam-textarea"
        rows={compact ? 3 : 4}
        placeholder="Paste or type an email message to visualize tokenization and keyword signals..."
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
      />

      <div className="spam-controls-row">
        <button
          type="button"
          className="spam-run-btn"
          disabled={!inputText.trim() || isRunning}
          onClick={() => runClassification(inputText)}
        >
          <Play size={13} aria-hidden="true" />
          <span>{isRunning ? 'Analyzing...' : 'Run Pipeline'}</span>
        </button>

        <button type="button" className="spam-reset-btn" onClick={handleReset}>
          <RotateCcw size={13} aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      <div className="pipeline-strip" aria-label="Pipeline step progress">
        {PIPELINE_STAGES.map((stage, idx) => (
          <div
            key={stage.id}
            className={`pipeline-step-pill ${activeStage >= idx ? 'is-lit' : ''}`}
          >
            <span className="step-num">{stage.step}</span>
            <span className="step-name">{stage.label}</span>
          </div>
        ))}
      </div>

      {result && (
        <div className="spam-output-panel" role="status" aria-live="polite">
          <div className="spam-verdict-row">
            <div className="spam-verdict-main">
              {result.label === 'Spam' ? (
                <ShieldAlert size={18} className="verdict-icon" aria-hidden="true" />
              ) : (
                <ShieldCheck size={18} className="verdict-icon" aria-hidden="true" />
              )}
              <div>
                <span className="verdict-kicker">Illustrative Output</span>
                <strong className="verdict-label">{result.label}</strong>
              </div>
            </div>

            <div className="verdict-stats">
              <span>{result.uniqueCount} unique tokens</span>
              <span>{result.matched.length} flagged terms</span>
            </div>
          </div>

          <div className="signal-meter">
            <div className="signal-meter-labels">
              <span>Heuristic Keyword Signal</span>
              <span>{result.signalIndex}%</span>
            </div>
            <div className="metric-bar-track" aria-hidden="true">
              <div
                className="metric-bar-fill"
                style={{ transform: `scaleX(${result.signalIndex / 100})` }}
              />
            </div>
          </div>

          {visibleTokens.length > 0 && (
            <div className="token-cloud" aria-label="Extracted tokens">
              {visibleTokens.map((tok, idx) => {
                const isFlagged = Boolean(SPAM_SIGNALS[tok]);
                return (
                  <span
                    key={`${tok}-${idx}`}
                    className={`token-chip ${isFlagged ? 'is-flagged' : ''}`}
                  >
                    {tok}
                  </span>
                );
              })}
              {result.tokens.length > visibleTokens.length && (
                <span className="token-chip is-more">
                  +{result.tokens.length - visibleTokens.length} more
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
