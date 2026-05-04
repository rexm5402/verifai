import { useState, useRef } from 'react'
import './index.css'

const API_BASE = import.meta.env.VITE_API_URL || ''

const VERDICT_CONFIG = {
  verified:    { color: 'var(--green)',  bg: 'var(--green-bg)',  border: 'var(--green-border)',  label: 'Verified',      dot: '#4ade80' },
  unsupported: { color: 'var(--red)',    bg: 'var(--red-bg)',    border: 'var(--red-border)',    label: 'Unsupported',   dot: '#f87171' },
  inconclusive:{ color: 'var(--yellow)', bg: 'var(--yellow-bg)', border: 'var(--yellow-border)', label: 'Inconclusive',  dot: '#fbbf24' },
  no_claims:   { color: 'var(--text-muted)', bg: 'var(--gray-bg)', border: 'var(--gray-border)', label: 'No Claims',    dot: '#6a6a8a' },
}

function SentenceChip({ sentence, active, onClick }) {
  const cfg = VERDICT_CONFIG[sentence.verdict]
  return (
    <span
      onClick={() => onClick(sentence)}
      style={{
        display: 'inline',
        background: active ? cfg.bg : 'transparent',
        color: active ? cfg.color : 'var(--text)',
        borderBottom: `2px solid ${sentence.verdict === 'no_claims' ? 'transparent' : cfg.color}`,
        borderRadius: '2px',
        padding: '1px 0',
        cursor: sentence.claims.length ? 'pointer' : 'default',
        transition: 'all 0.15s ease',
        lineHeight: 1.9,
      }}
    >
      {sentence.text}{' '}
    </span>
  )
}

function ClaimPanel({ sentence, onClose }) {
  if (!sentence) return null
  const cfg = VERDICT_CONFIG[sentence.verdict]

  return (
    <div style={{
      position: 'fixed', top: 0, right: 0, height: '100vh', width: '380px',
      background: 'var(--bg-card)', borderLeft: '1px solid var(--border)',
      padding: '32px 24px', overflowY: 'auto', zIndex: 100,
      animation: 'slideIn 0.2s ease',
    }}>
      <style>{`@keyframes slideIn { from { transform: translateX(40px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>

      <button onClick={onClose} style={{
        position: 'absolute', top: '20px', right: '20px',
        background: 'none', border: '1px solid var(--border)', color: 'var(--text-muted)',
        borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
      }}>✕ close</button>

      <div style={{ marginBottom: '20px' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '6px',
          background: cfg.bg, border: `1px solid ${cfg.border}`,
          borderRadius: '20px', padding: '4px 12px', marginBottom: '12px',
        }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot }} />
          <span style={{ color: cfg.color, fontSize: '12px', fontWeight: 600, letterSpacing: '0.05em' }}>
            {cfg.label.toUpperCase()}
          </span>
        </div>
        <p style={{ color: 'var(--text)', fontSize: '15px', lineHeight: 1.7 }}>{sentence.text}</p>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: '11px', letterSpacing: '0.1em', marginBottom: '14px', fontFamily: 'Space Mono, monospace' }}>
          EXTRACTED CLAIMS ({sentence.claims.length})
        </p>
        {sentence.claims.map((c, i) => {
          const ccfg = VERDICT_CONFIG[c.verdict]
          return (
            <div key={i} style={{
              background: 'var(--bg)', border: `1px solid ${ccfg.border}`,
              borderRadius: '8px', padding: '14px', marginBottom: '10px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: ccfg.dot }} />
                <span style={{ color: ccfg.color, fontSize: '11px', fontWeight: 600, letterSpacing: '0.08em' }}>
                  {ccfg.label.toUpperCase()}
                </span>
                <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '11px', fontFamily: 'Space Mono, monospace' }}>
                  {Math.round(c.confidence * 100)}%
                </span>
              </div>
              <p style={{ color: 'var(--text)', fontSize: '13px', lineHeight: 1.6, marginBottom: '10px' }}>{c.claim}</p>
              {c.sources.length > 0 && (
                <div>
                  {c.sources.map((src, j) => (
                    <a key={j} href={src} target="_blank" rel="noopener noreferrer" style={{
                      display: 'block', color: 'var(--accent)', fontSize: '11px',
                      fontFamily: 'Space Mono, monospace', textDecoration: 'none',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      marginBottom: '3px', opacity: 0.8,
                    }}>
                      ↗ {src}
                    </a>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function StatsBar({ data }) {
  const total = data.sentences.filter(s => s.verdict !== 'no_claims').length || 1
  return (
    <div style={{
      display: 'flex', gap: '12px', flexWrap: 'wrap',
      padding: '16px 20px', background: 'var(--bg-card)',
      border: '1px solid var(--border)', borderRadius: '10px', marginBottom: '24px',
    }}>
      {[
        { label: 'Claims Found', val: data.total_claims, color: 'var(--accent)' },
        { label: 'Verified', val: data.verified_count, color: 'var(--green)' },
        { label: 'Unsupported', val: data.unsupported_count, color: 'var(--red)' },
        { label: 'Inconclusive', val: data.inconclusive_count, color: 'var(--yellow)' },
      ].map(({ label, val, color }) => (
        <div key={label} style={{ flex: '1 1 100px', minWidth: '80px' }}>
          <div style={{ color, fontSize: '24px', fontWeight: 800, fontFamily: 'Space Mono, monospace' }}>{val}</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '11px', letterSpacing: '0.06em' }}>{label.toUpperCase()}</div>
        </div>
      ))}
    </div>
  )
}

const EXAMPLE_TEXT = `The James Webb Space Telescope was launched on December 25, 2021. It orbits the Sun at the L2 Lagrange point, about 1.5 million kilometers from Earth. NASA invented the internet in 1969 to connect scientists across universities. The telescope's primary mirror is 6.5 meters in diameter, larger than Hubble's 2.4-meter mirror. Water boils at 100 degrees Celsius at sea level.`

export default function App() {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [activeSentence, setActiveSentence] = useState(null)
  const textareaRef = useRef(null)

  const handleVerify = async () => {
    if (!text.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    setActiveSentence(null)

    try {
      const res = await fetch(`${API_BASE}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Verification failed.')
      }
      const data = await res.json()
      setResult(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSentenceClick = (sentence) => {
    if (!sentence.claims.length) return
    setActiveSentence(prev => prev?.index === sentence.index ? null : sentence)
  }

  const charCount = text.length
  const overLimit = charCount > 5000

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <header style={{
        borderBottom: '1px solid var(--border)',
        padding: '0 40px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: '60px', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '28px', height: '28px', borderRadius: '6px',
            background: 'var(--accent)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '14px',
          }}>✓</div>
          <span style={{ fontWeight: 800, fontSize: '18px', letterSpacing: '-0.02em' }}>VerifAI</span>
          <span style={{
            background: 'var(--accent-glow)', color: 'var(--accent)',
            border: '1px solid rgba(124,106,247,0.3)',
            fontSize: '10px', fontFamily: 'Space Mono, monospace',
            padding: '2px 7px', borderRadius: '4px', letterSpacing: '0.08em',
          }}>BETA</span>
        </div>
        <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontFamily: 'Space Mono, monospace' }}>
          LLM Hallucination Detector
        </span>
      </header>

      {/* Main */}
      <main style={{
        flex: 1, padding: '40px',
        maxWidth: activeSentence ? 'calc(100% - 380px)' : '860px',
        margin: '0 auto', width: '100%',
        transition: 'max-width 0.2s ease',
      }}>

        {/* Hero */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{
            fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800,
            letterSpacing: '-0.03em', lineHeight: 1.15, marginBottom: '12px',
          }}>
            Does this AI output<br />
            <span style={{ color: 'var(--accent)' }}>actually check out?</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '15px', maxWidth: '500px', lineHeight: 1.7 }}>
            Paste any AI-generated text. We extract every factual claim, verify it against live web sources,
            and show you which sentences to trust.
          </p>
        </div>

        {/* Input area */}
        <div style={{
          background: 'var(--bg-card)', border: `1px solid ${overLimit ? 'var(--red)' : 'var(--border)'}`,
          borderRadius: '12px', overflow: 'hidden', marginBottom: '16px',
          transition: 'border-color 0.2s ease',
          boxShadow: '0 0 0 0 transparent',
        }}>
          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Paste AI-generated text here..."
            style={{
              width: '100%', minHeight: '180px', padding: '20px',
              background: 'transparent', border: 'none', outline: 'none',
              color: 'var(--text)', fontFamily: 'Syne, sans-serif',
              fontSize: '15px', resize: 'vertical', lineHeight: 1.7,
            }}
          />
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '10px 20px', borderTop: '1px solid var(--border)',
          }}>
            <button
              onClick={() => { setText(EXAMPLE_TEXT); setResult(null) }}
              style={{
                background: 'none', border: 'none', color: 'var(--text-muted)',
                fontSize: '12px', fontFamily: 'Space Mono, monospace',
                cursor: 'pointer', padding: 0, textDecoration: 'underline',
              }}
            >
              try example
            </button>
            <span style={{
              color: overLimit ? 'var(--red)' : 'var(--text-dim)',
              fontSize: '12px', fontFamily: 'Space Mono, monospace',
            }}>
              {charCount}/5000
            </span>
          </div>
        </div>

        <button
          onClick={handleVerify}
          disabled={loading || !text.trim() || overLimit}
          style={{
            width: '100%', padding: '14px',
            background: loading || !text.trim() || overLimit ? 'var(--bg-hover)' : 'var(--accent)',
            color: loading || !text.trim() || overLimit ? 'var(--text-muted)' : '#fff',
            border: 'none', borderRadius: '10px',
            fontSize: '15px', fontWeight: 700, fontFamily: 'Syne, sans-serif',
            cursor: loading || !text.trim() || overLimit ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease', letterSpacing: '0.02em',
            marginBottom: '32px',
          }}
        >
          {loading ? '⟳  Analyzing claims...' : '→  Verify Text'}
        </button>

        {/* Error */}
        {error && (
          <div style={{
            background: 'var(--red-bg)', border: '1px solid var(--red-border)',
            borderRadius: '8px', padding: '14px 18px', marginBottom: '24px', color: 'var(--red)',
            fontFamily: 'Space Mono, monospace', fontSize: '13px',
          }}>
            ✗ {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div style={{ animation: 'pulse 1.5s ease-in-out infinite' }}>
            <style>{`@keyframes pulse { 0%,100% { opacity:0.5 } 50% { opacity:1 } }`}</style>
            {[...Array(4)].map((_, i) => (
              <div key={i} style={{
                height: '18px', background: 'var(--bg-card)', borderRadius: '4px',
                marginBottom: '10px', width: `${70 + (i % 3) * 10}%`,
              }} />
            ))}
          </div>
        )}

        {/* Results */}
        {result && !loading && (
          <div>
            <StatsBar data={result} />

            {/* Legend */}
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
              {Object.entries(VERDICT_CONFIG).map(([key, cfg]) => (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '10px', height: '2px', background: cfg.dot, borderRadius: '1px' }} />
                  <span style={{ color: 'var(--text-muted)', fontSize: '12px', fontFamily: 'Space Mono, monospace' }}>
                    {cfg.label}
                  </span>
                </div>
              ))}
              <span style={{ color: 'var(--text-dim)', fontSize: '12px', fontFamily: 'Space Mono, monospace' }}>
                · click a sentence to inspect claims
              </span>
            </div>

            {/* Annotated text */}
            <div style={{
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: '12px', padding: '28px',
              fontSize: '16px', lineHeight: 2,
            }}>
              {result.sentences.map((s) => (
                <SentenceChip
                  key={s.index}
                  sentence={s}
                  active={activeSentence?.index === s.index}
                  onClick={handleSentenceClick}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Side panel */}
      {activeSentence && (
        <ClaimPanel sentence={activeSentence} onClose={() => setActiveSentence(null)} />
      )}
    </div>
  )
}
