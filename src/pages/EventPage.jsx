import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import Nav from '../components/Nav'

const EVENT_EMOJIS = { wedding: '💍', birthday: '🎂', burial: '🕊️', graduation: '🎓', naming: '👶', other: '🎊' }

// ── NFC Writer Component ──────────────────────────────────────────────
function NFCWriter({ sprayUrl, eventName }) {
  const [nfcStatus, setNfcStatus] = useState('idle') // idle | writing | success | error | unsupported
  const [nfcError, setNfcError] = useState('')
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    setIsIOS(ios)
    if (!('NDEFReader' in window)) setNfcStatus('unsupported')
  }, [])

  async function writeNFC() {
    if (!('NDEFReader' in window)) {
      setNfcStatus('unsupported')
      return
    }
    setNfcStatus('writing')
    setNfcError('')
    try {
      const ndef = new window.NDEFReader()
      await ndef.write({
        records: [
          {
            recordType: 'url',
            data: sprayUrl,
          },
        ],
      })
      setNfcStatus('success')
      // Reset after 4 seconds so they can write another tag
      setTimeout(() => setNfcStatus('idle'), 4000)
    } catch (err) {
      setNfcStatus('error')
      if (err.name === 'NotAllowedError') {
        setNfcError('NFC permission denied. Please allow NFC access.')
      } else if (err.name === 'NotSupportedError') {
        setNfcError('NFC not supported on this device.')
      } else if (err.name === 'AbortError') {
        setNfcError('Write cancelled.')
        setNfcStatus('idle')
      } else {
        setNfcError(err.message || 'Could not write to NFC tag.')
      }
    }
  }

  // iOS — Web NFC not supported, show instructions instead
  if (isIOS) {
    return (
      <div style={{ marginTop: 12 }}>
        <div style={{ background: 'var(--gold-pale)', border: '1px solid var(--border-gold)', borderRadius: 14, padding: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <span style={{ fontSize: 20, flexShrink: 0 }}>📱</span>
            <div>
              <p style={{ fontWeight: 600, fontSize: 14, color: 'var(--green)', marginBottom: 4 }}>NFC on iPhone</p>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                iOS doesn't support writing NFC tags from the browser. To write your Odogwu NFC tag on iPhone, use a free app like <strong>NFC Tools</strong> from the App Store — paste your spray link and tap Write.
              </p>
              <button
                onClick={() => navigator.clipboard.writeText(sprayUrl)}
                style={{ marginTop: 10, background: 'var(--green)', color: 'var(--gold-light)', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, cursor: 'pointer', fontWeight: 500 }}>
                Copy spray link →
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Not supported (non-Android or HTTP)
  if (nfcStatus === 'unsupported') {
    return (
      <div style={{ marginTop: 12 }}>
        <div style={{ background: '#f8f6f1', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <span style={{ fontSize: 20 }}>ℹ️</span>
            <div>
              <p style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', marginBottom: 4 }}>NFC writing</p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                NFC writing requires Android Chrome over HTTPS. On desktop, use a free app like <strong>NFC Tools</strong> to write your spray link to an NFC sticker.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ marginTop: 12 }}>
      {/* Write button */}
      {nfcStatus === 'idle' && (
        <button
          onClick={writeNFC}
          style={{
            width: '100%', padding: '13px 16px', borderRadius: 14,
            background: 'var(--green)', color: 'var(--gold-light)',
            border: 'none', cursor: 'pointer', fontSize: 15, fontWeight: 600,
            fontFamily: 'Syne', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            transition: 'all 0.2s',
          }}>
          <NFCIcon /> Write to NFC Tag
        </button>
      )}

      {/* Writing — hold phone to tag */}
      {nfcStatus === 'writing' && (
        <div style={{ background: 'var(--green)', borderRadius: 14, padding: '18px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>📡</div>
          <p style={{ fontFamily: 'Syne', fontWeight: 700, color: 'var(--gold-light)', fontSize: 16, marginBottom: 4 }}>
            Hold phone to NFC tag
          </p>
          <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13 }}>
            Keep your phone steady against the NFC sticker until writing completes
          </p>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 14 }}>
            {[0,1,2].map(i => (
              <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--gold)', animation: `pulse-gold 1.2s ${i*0.2}s ease-in-out infinite` }} />
            ))}
          </div>
        </div>
      )}

      {/* Success */}
      {nfcStatus === 'success' && (
        <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: 14, padding: '16px', textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 6 }}>✅</div>
          <p style={{ fontWeight: 700, fontSize: 15, color: '#16a34a', marginBottom: 4 }}>NFC tag written!</p>
          <p style={{ fontSize: 13, color: '#15803d' }}>
            Guests can now tap this tag to spray money at {eventName}
          </p>
        </div>
      )}

      {/* Error */}
      {nfcStatus === 'error' && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 14, padding: 16 }}>
          <p style={{ fontWeight: 600, color: '#dc2626', fontSize: 14, marginBottom: 4 }}>NFC write failed</p>
          <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{nfcError}</p>
          <button onClick={() => setNfcStatus('idle')} style={{ background: '#dc2626', color: 'white', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, cursor: 'pointer' }}>
            Try again
          </button>
        </div>
      )}

      {/* What's an NFC tag? helper */}
      {nfcStatus === 'idle' && (
        <details style={{ marginTop: 10 }}>
          <summary style={{ fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer', userSelect: 'none' }}>
            What's an NFC tag?
          </summary>
          <div style={{ background: '#f8f6f1', borderRadius: 10, padding: 12, marginTop: 8, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            NFC stickers are small programmable chips you stick anywhere — on a table card, a printed sign, even a wristband. Guests tap their Android phone on it and your spray page opens instantly. No QR scan needed.
            <br /><br />
            <strong>Where to buy:</strong> Search "NFC NTAG215 stickers" on Jumia or Amazon. Usually ₦1,000–₦3,000 for a pack of 10.
          </div>
        </details>
      )}
    </div>
  )
}

function NFCIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
    </svg>
  )
}

// ── Sharing tabs ──────────────────────────────────────────────────────
const SHARE_TABS = [
  { id: 'qr', label: 'QR Code' },
  { id: 'nfc', label: 'NFC Tag' },
  { id: 'link', label: 'Share Link' },
]

// ── Main EventPage ─────────────────────────────────────────────────────
export default function EventPage() {
  const { eventId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [sprays, setSprays] = useState([])
  const [qrUrl, setQrUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [shareTab, setShareTab] = useState('qr')

  const sprayUrl = `${window.location.origin}/spray/${eventId}`

  useEffect(() => {
    fetchEvent()
    generateQR()

    const channel = supabase
      .channel(`event-${eventId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'sprays',
        filter: `event_id=eq.${eventId}`
      }, (payload) => {
        if (payload.new.status === 'completed') {
          setSprays(prev => [payload.new, ...prev])
          setEvent(prev => prev ? {
            ...prev,
            total_received: (prev.total_received || 0) + payload.new.amount,
            spray_count: (prev.spray_count || 0) + 1,
          } : prev)
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'sprays',
        filter: `event_id=eq.${eventId}`
      }, (payload) => {
        if (payload.new.status === 'completed') {
          setSprays(prev => {
            const exists = prev.find(s => s.id === payload.new.id)
            if (exists) return prev.map(s => s.id === payload.new.id ? payload.new : s)
            return [payload.new, ...prev]
          })
          setEvent(prev => prev ? {
            ...prev,
            total_received: (prev.total_received || 0) + payload.new.amount,
            spray_count: (prev.spray_count || 0) + 1,
          } : prev)
        }
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [eventId])

  async function fetchEvent() {
    const [evRes, spraysRes] = await Promise.all([
      supabase.from('events').select('*').eq('id', eventId).single(),
      supabase.from('sprays').select('*')
        .eq('event_id', eventId)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(50),
    ])
    setEvent(evRes.data)
    setSprays(spraysRes.data || [])
    setLoading(false)
  }

  async function generateQR() {
    try {
      const url = await QRCode.toDataURL(sprayUrl, {
        width: 300, margin: 2,
        color: { dark: '#0a3d2b', light: '#faf7f0' },
        errorCorrectionLevel: 'H',
      })
      setQrUrl(url)
    } catch {}
  }

  function copyLink() {
    navigator.clipboard.writeText(sprayUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function nativeShare() {
    if (navigator.share) {
      navigator.share({
        title: `Spray money at ${event.name}!`,
        text: `💰 Tap to spray money at ${event.name} — powered by Odogwu 🎊`,
        url: sprayUrl,
      })
    } else {
      copyLink()
    }
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--cream)', fontFamily: 'Syne', color: 'var(--green)', fontSize: 20 }}>
      Loading event...
    </div>
  )

  if (!event) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      Event not found
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)' }}>
      <Nav />
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 24px' }} className="fade-in">

        <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 14, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 4 }}>
          ← Dashboard
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '420px 1fr', gap: 24, alignItems: 'start' }}>

          {/* ── Left: Share panel ── */}
          <div>
            <div className="card" style={{ borderRadius: 24, padding: 24 }}>

              {/* Event header */}
              <div style={{ textAlign: 'center', marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontSize: 32, marginBottom: 6 }}>{EVENT_EMOJIS[event.type] || '🎊'}</div>
                <h1 style={{ fontSize: 20, color: 'var(--green)', marginBottom: 4, lineHeight: 1.2 }}>{event.name}</h1>
                {event.location && <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>📍 {event.location}</p>}
                <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 2 }}>
                  {new Date(event.event_date).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>

              {/* Share method tabs */}
              <div style={{ display: 'flex', background: '#f0ece4', borderRadius: 12, padding: 3, marginBottom: 20, gap: 3 }}>
                {SHARE_TABS.map(t => (
                  <button key={t.id} onClick={() => setShareTab(t.id)} style={{
                    flex: 1, padding: '9px 4px', borderRadius: 10, fontSize: 13, fontWeight: 500,
                    border: 'none', cursor: 'pointer', transition: 'all 0.15s',
                    background: shareTab === t.id ? 'white' : 'transparent',
                    color: shareTab === t.id ? 'var(--green)' : 'var(--text-muted)',
                    boxShadow: shareTab === t.id ? 'var(--shadow)' : 'none',
                  }}>{t.label}</button>
                ))}
              </div>

              {/* QR Code tab */}
              {shareTab === 'qr' && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ background: 'var(--gold-pale)', border: '2px solid var(--border-gold)', borderRadius: 20, padding: 16, display: 'inline-block', marginBottom: 14 }}>
                    {qrUrl
                      ? <img src={qrUrl} alt="Spray QR code" style={{ width: 210, height: 210, display: 'block' }} />
                      : <div style={{ width: 210, height: 210, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Generating...</div>
                    }
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                    Guests scan this with any camera app
                  </p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn-primary" onClick={copyLink} style={{ flex: 1, justifyContent: 'center', fontSize: 13, padding: '11px 12px' }}>
                      {copied ? '✓ Copied!' : '🔗 Copy Link'}
                    </button>
                    {qrUrl && (
                      <a href={qrUrl} download={`odogwu-qr-${eventId}.png`} className="btn-outline" style={{ flex: 1, justifyContent: 'center', fontSize: 13, padding: '11px 12px', textAlign: 'center' }}>
                        ↓ Save QR
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* NFC tab */}
              {shareTab === 'nfc' && (
                <div>
                  <div style={{ textAlign: 'center', marginBottom: 16 }}>
                    <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', fontSize: 32 }}>
                      📡
                    </div>
                    <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      Write your spray link to an NFC sticker. Guests tap their phone on it — spray page opens instantly. No scanning needed.
                    </p>
                  </div>

                  {/* How it works steps */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                    {[
                      { n: '1', text: 'Get a blank NFC sticker (NTAG213/215)' },
                      { n: '2', text: 'Tap "Write to NFC Tag" below' },
                      { n: '3', text: 'Hold your phone against the sticker' },
                      { n: '4', text: 'Place the sticker on your table or event card' },
                    ].map(step => (
                      <div key={step.n} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                        <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--green)', color: 'var(--gold-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>
                          {step.n}
                        </div>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{step.text}</p>
                      </div>
                    ))}
                  </div>

                  <NFCWriter sprayUrl={sprayUrl} eventName={event.name} />
                </div>
              )}

              {/* Share Link tab */}
              {shareTab === 'link' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {/* URL preview */}
                  <div style={{ background: '#f8f6f1', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sprayUrl}</span>
                    <button onClick={copyLink} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--green)', fontWeight: 600, fontSize: 13, flexShrink: 0 }}>
                      {copied ? '✓' : 'Copy'}
                    </button>
                  </div>

                  {/* WhatsApp */}
                  <a href={`https://wa.me/?text=${encodeURIComponent(`💰 Spray money at ${event.name}!\n\nTap here: ${sprayUrl}\n\nPowered by Odogwu 🎊`)}`}
                    target="_blank" rel="noopener noreferrer"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '13px', background: '#25D366', borderRadius: 12, color: 'white', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>
                    <span>Share on WhatsApp</span>
                  </a>

                  {/* Native share (mobile) */}
                  <button onClick={nativeShare} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '13px', background: 'var(--green)', borderRadius: 12, color: 'var(--gold-light)', fontWeight: 600, fontSize: 14, border: 'none', cursor: 'pointer' }}>
                    Share via...
                  </button>

                  <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
                    Anyone with this link can spray you money — no app needed
                  </p>
                </div>
              )}
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 16 }}>
              <div className="card" style={{ borderRadius: 16, textAlign: 'center' }}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Total received</p>
                <div style={{ fontFamily: 'Syne', fontSize: 24, fontWeight: 800, color: 'var(--green)' }}>
                  ₦{(event.total_received || 0).toLocaleString()}
                </div>
              </div>
              <div className="card" style={{ borderRadius: 16, textAlign: 'center' }}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Sprayers</p>
                <div style={{ fontFamily: 'Syne', fontSize: 24, fontWeight: 800, color: 'var(--green)' }}>
                  {event.spray_count || 0}
                </div>
              </div>
            </div>
          </div>

          {/* ── Right: Live feed ── */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <h2 style={{ fontSize: 20, color: 'var(--green)' }}>Live Spray Feed</h2>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', animation: 'pulse-gold 2s infinite' }} />
            </div>

            <div className="card" style={{ borderRadius: 20, padding: 0, overflow: 'hidden', maxHeight: 560, overflowY: 'auto' }}>
              {sprays.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 52, color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>💸</div>
                  <p style={{ fontWeight: 500, marginBottom: 6 }}>Waiting for sprays...</p>
                  <p style={{ fontSize: 13 }}>Share your QR code or NFC tag to start</p>
                </div>
              ) : (
                sprays.map((s, i) => (
                  <div key={s.id || i} style={{
                    padding: '16px 20px',
                    borderBottom: i < sprays.length - 1 ? '1px solid var(--border)' : 'none',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                    background: i === 0 ? 'var(--gold-pale)' : 'white',
                    transition: 'background 0.5s',
                    animation: i === 0 ? 'fadeIn 0.4s ease' : 'none',
                  }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: '50%', background: 'var(--green)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'var(--gold-light)', fontWeight: 700, fontSize: 15,
                        fontFamily: 'Syne', flexShrink: 0,
                      }}>
                        {(s.guest_name || 'A')[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                          {s.guest_name || 'Anonymous'}
                        </div>
                        {s.shoutout && (
                          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3, fontStyle: 'italic' }}>
                            "{s.shoutout}"
                          </div>
                        )}
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                          {new Date(s.created_at).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontFamily: 'Syne', fontWeight: 800, color: 'var(--green)', fontSize: 18, whiteSpace: 'nowrap' }}>
                      ₦{(s.amount || 0).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .event-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}
