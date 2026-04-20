import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import Nav from '../components/Nav'

export default function EventPage() {
  const { eventId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [sprays, setSprays] = useState([])
  const [qrUrl, setQrUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const canvasRef = useRef()

  const sprayUrl = `${window.location.origin}/spray/${eventId}`

  useEffect(() => {
    fetchEvent()
    generateQR()

    const channel = supabase
      .channel(`event-${eventId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sprays', filter: `event_id=eq.${eventId}` }, (payload) => {
        setSprays(prev => [payload.new, ...prev])
        // Update event totals
        setEvent(prev => prev ? { ...prev, total_received: (prev.total_received || 0) + payload.new.amount, spray_count: (prev.spray_count || 0) + 1 } : prev)
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [eventId])

  async function fetchEvent() {
    const [evRes, spraysRes] = await Promise.all([
      supabase.from('events').select('*').eq('id', eventId).single(),
      supabase.from('sprays').select('*').eq('event_id', eventId).order('created_at', { ascending: false }).limit(50),
    ])
    setEvent(evRes.data)
    setSprays(spraysRes.data || [])
    setLoading(false)
  }

  async function generateQR() {
    try {
      const url = await QRCode.toDataURL(sprayUrl, {
        width: 280, margin: 2,
        color: { dark: '#0a3d2b', light: '#faf7f0' }
      })
      setQrUrl(url)
    } catch {}
  }

  function copyLink() {
    navigator.clipboard.writeText(sprayUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--cream)', fontFamily: 'Syne', color: 'var(--green)', fontSize: 20 }}>Loading event...</div>
  if (!event) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Event not found</div>

  const EVENT_EMOJIS = { wedding: '💍', birthday: '🎂', burial: '🕊️', graduation: '🎓', naming: '👶', other: '🎊' }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)' }}>
      <Nav />
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 24px' }} className="fade-in">
        <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 14, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 4 }}>
          ← Dashboard
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
          {/* Left — QR and share */}
          <div>
            <div className="card" style={{ borderRadius: 24, textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{EVENT_EMOJIS[event.type] || '🎊'}</div>
              <h1 style={{ fontSize: 22, color: 'var(--green)', marginBottom: 4 }}>{event.name}</h1>
              {event.location && <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 4 }}>📍 {event.location}</p>}
              <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>
                {new Date(event.event_date).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </p>

              {/* QR Code */}
              <div style={{ background: 'var(--gold-pale)', border: '2px solid var(--border-gold)', borderRadius: 20, padding: 20, display: 'inline-block', marginBottom: 20 }}>
                {qrUrl ? (
                  <img src={qrUrl} alt="Spray QR code" style={{ width: 220, height: 220, display: 'block' }} />
                ) : (
                  <div style={{ width: 220, height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>Generating...</div>
                )}
              </div>

              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
                Guests scan this to spray you money
              </p>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-primary" onClick={copyLink} style={{ flex: 1, justifyContent: 'center', fontSize: 14 }}>
                  {copied ? '✓ Copied!' : '🔗 Copy Link'}
                </button>
                {qrUrl && (
                  <a href={qrUrl} download={`odogwu-${event.name}.png`} className="btn-outline" style={{ flex: 1, justifyContent: 'center', fontSize: 14, textAlign: 'center' }}>
                    ↓ Save QR
                  </a>
                )}
              </div>

              {/* Share on WhatsApp */}
              <a href={`https://wa.me/?text=${encodeURIComponent(`💰 Spray me money at ${event.name}!\n\nTap the link to spray: ${sprayUrl}\n\nPowered by Odogwu 🎊`)}`}
                target="_blank" rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10, padding: '12px', background: '#25D366', borderRadius: 12, color: 'white', fontWeight: 500, fontSize: 14 }}>
                <span>Share on WhatsApp</span>
              </a>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 16 }}>
              <div className="card" style={{ borderRadius: 16, textAlign: 'center' }}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Total received</p>
                <div style={{ fontFamily: 'Syne', fontSize: 22, fontWeight: 800, color: 'var(--green)' }}>₦{(event.total_received || 0).toLocaleString()}</div>
              </div>
              <div className="card" style={{ borderRadius: 16, textAlign: 'center' }}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Sprayers</p>
                <div style={{ fontFamily: 'Syne', fontSize: 22, fontWeight: 800, color: 'var(--green)' }}>{event.spray_count || 0}</div>
              </div>
            </div>
          </div>

          {/* Right — Live feed */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <h2 style={{ fontSize: 20, color: 'var(--green)' }}>Live Spray Feed</h2>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', animation: 'pulse-gold 2s infinite' }} />
            </div>

            <div className="card" style={{ borderRadius: 20, padding: 0, overflow: 'hidden', maxHeight: 520, overflowY: 'auto' }}>
              {sprays.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: 36, marginBottom: 12 }}>💸</div>
                  <p>Waiting for sprays...</p>
                  <p style={{ fontSize: 13, marginTop: 8 }}>Share your QR code to start receiving</p>
                </div>
              ) : (
                sprays.map((s, i) => (
                  <div key={s.id || i} style={{
                    padding: '16px 20px', borderBottom: '1px solid var(--border)',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                    background: i === 0 ? 'var(--gold-pale)' : 'white',
                    transition: 'background 0.5s'
                  }}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                      <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold-light)', fontWeight: 700, fontSize: 14, fontFamily: 'Syne', flexShrink: 0 }}>
                        {(s.guest_name || 'A')[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{s.guest_name || 'Anonymous'}</div>
                        {s.shoutout && <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2, fontStyle: 'italic' }}>"{s.shoutout}"</div>}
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

      <style>{`@media (max-width: 768px) { .grid-two { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  )
}
