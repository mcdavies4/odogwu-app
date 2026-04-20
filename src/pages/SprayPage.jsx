import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { anchor } from '../lib/anchor'
import { useAuth } from '../hooks/useAuth'

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000, 20000]
const DENOMINATIONS = [
  { value: 200, label: '₦200', color: '#2E7D32' },
  { value: 500, label: '₦500', color: '#1565C0' },
  { value: 1000, label: '₦1000', color: '#B71C1C' },
]

function NairaNote({ x, y, denom, id }) {
  const rot = Math.random() * 60 - 30
  const dx = (Math.random() * 120 - 60) + 'px'
  return (
    <div style={{
      position: 'fixed', left: x, top: y, pointerEvents: 'none', zIndex: 9999,
      '--rot': `${rot}deg`, '--dx': dx,
      animation: 'flyNote 1.2s ease-out forwards',
      fontSize: 28, userSelect: 'none',
    }}>
      💵
    </div>
  )
}

function Confetti() {
  const pieces = [...Array(30)].map((_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 1.5,
    color: ['#d4a017', '#0a3d2b', '#f0c040', '#ffffff', '#fdf3d0'][Math.floor(Math.random() * 5)],
    size: Math.random() * 8 + 4,
  }))
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9998, overflow: 'hidden' }}>
      {pieces.map(p => (
        <div key={p.id} style={{
          position: 'absolute', left: `${p.x}%`, top: -10,
          width: p.size, height: p.size, background: p.color, borderRadius: 2,
          animation: `confetti-fall 2.5s ${p.delay}s ease-in forwards`,
        }} />
      ))}
    </div>
  )
}

export default function SprayPage() {
  const { eventId } = useParams()
  const { user, profile } = useAuth()
  const [event, setEvent] = useState(null)
  const [step, setStep] = useState('info') // info | amount | spray | confirm | success
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [notes, setNotes] = useState([])
  const [showConfetti, setShowConfetti] = useState(false)
  const sprayAreaRef = useRef()

  const [form, setForm] = useState({ amount: 1000, customAmount: '', guestName: '', shoutout: '', denom: 1000 })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const finalAmount = form.customAmount ? parseInt(form.customAmount) : form.amount

  useEffect(() => {
    supabase.from('events').select('*, profiles!events_owner_id_fkey(first_name, last_name, anchor_account_id)')
      .eq('id', eventId).single()
      .then(({ data }) => { setEvent(data); setLoading(false) })
  }, [eventId])

  function sprayNotes(e) {
    if (step !== 'spray') return
    const rect = sprayAreaRef.current?.getBoundingClientRect()
    const x = e.clientX || (e.touches?.[0]?.clientX) || (rect?.left + rect?.width / 2)
    const y = e.clientY || (e.touches?.[0]?.clientY) || (rect?.top + rect?.height / 2)
    const newNotes = [...Array(4)].map((_, i) => ({
      id: Date.now() + i, x: x + (Math.random() * 40 - 20), y: y + (Math.random() * 20 - 10), denom: form.denom
    }))
    setNotes(prev => [...prev, ...newNotes])
    setTimeout(() => setNotes(prev => prev.filter(n => !newNotes.map(x => x.id).includes(n.id))), 1400)
  }

  async function handlePay() {
    if (!finalAmount || finalAmount < 100) { setError('Minimum spray is ₦100'); return }
    setProcessing(true); setError('')
    try {
      const celebrantAnchorId = event?.profiles?.anchor_account_id || event?.celebrant_anchor_id

      if (profile?.anchor_account_id && celebrantAnchorId) {
        // Real Anchor transfer
        const res = await anchor.transfer({
          fromAccountId: profile.anchor_account_id,
          toAccountId: celebrantAnchorId,
          amount: finalAmount,
          narration: `Odogwu Spray — ${form.guestName || 'Anonymous'} at ${event.name}`,
        })
        if (res?.error) throw new Error(res.error.message || 'Transfer failed')
      }

      // Record spray in Supabase
      await supabase.from('sprays').insert({
        event_id: eventId,
        celebrant_id: event.owner_id,
        guest_id: user?.id || null,
        guest_name: form.guestName || 'Anonymous',
        shoutout: form.shoutout || null,
        amount: finalAmount,
        anchor_reference: `spray_${Date.now()}`,
      })

      // Update event totals
      await supabase.from('events').update({
        total_received: (event.total_received || 0) + finalAmount,
        spray_count: (event.spray_count || 0) + 1,
      }).eq('id', eventId)

      setStep('success')
      setShowConfetti(true)
      setTimeout(() => setShowConfetti(false), 3000)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    }
    setProcessing(false)
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--green)', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontFamily: 'Syne', fontSize: 32, fontWeight: 800, color: 'var(--gold-light)' }}>ODOGWU</div>
      <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 15 }}>Loading event...</div>
    </div>
  )

  if (!event) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--green)', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 48 }}>😕</div>
      <div style={{ fontFamily: 'Syne', fontSize: 22, color: 'white' }}>Event not found</div>
    </div>
  )

  const EVENT_EMOJIS = { wedding: '💍', birthday: '🎂', burial: '🕊️', graduation: '🎓', naming: '👶', other: '🎊' }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--green)', display: 'flex', flexDirection: 'column' }}>
      {/* Flying notes */}
      {notes.map(n => <NairaNote key={n.id} {...n} />)}
      {showConfetti && <Confetti />}

      {/* Header */}
      <div style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(212,160,23,0.15)' }}>
        <div style={{ fontFamily: 'Syne', fontSize: 22, fontWeight: 800, color: 'var(--gold-light)' }}>ODOGWU</div>
        <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>Spray Money. Feel the Vibe.</div>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 20px' }}>
        <div style={{ width: '100%', maxWidth: 440 }}>

          {/* STEP: Event info */}
          {step === 'info' && (
            <div className="fade-in" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>{EVENT_EMOJIS[event.type] || '🎊'}</div>
              <h1 style={{ fontFamily: 'Syne', fontSize: 28, fontWeight: 800, color: 'white', marginBottom: 8 }}>{event.name}</h1>
              {event.location && <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, marginBottom: 4 }}>📍 {event.location}</p>}
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 16 }}>
                {new Date(event.event_date).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              {event.description && (
                <div style={{ background: 'rgba(212,160,23,0.12)', border: '1px solid rgba(212,160,23,0.25)', borderRadius: 14, padding: 16, marginBottom: 24 }}>
                  <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 15, fontStyle: 'italic', lineHeight: 1.6 }}>"{event.description}"</p>
                </div>
              )}
              <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: '12px 16px', marginBottom: 28, display: 'flex', justifyContent: 'space-around' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'Syne', fontSize: 22, fontWeight: 700, color: 'var(--gold-light)' }}>₦{(event.total_received || 0).toLocaleString()}</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>Total sprayed</div>
                </div>
                <div style={{ width: 1, background: 'rgba(255,255,255,0.1)' }} />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'Syne', fontSize: 22, fontWeight: 700, color: 'var(--gold-light)' }}>{event.spray_count || 0}</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>Sprayers</div>
                </div>
              </div>
              <button className="btn-gold" onClick={() => setStep('amount')} style={{ width: '100%', justifyContent: 'center', padding: '18px', fontSize: 18, borderRadius: 16 }}>
                💸 Spray Money
              </button>
            </div>
          )}

          {/* STEP: Amount */}
          {step === 'amount' && (
            <div className="fade-in">
              <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 20, padding: 24 }}>
                <h2 style={{ fontFamily: 'Syne', fontSize: 22, color: 'white', marginBottom: 6 }}>How much?</h2>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 24 }}>Spraying for: <strong style={{ color: 'var(--gold-light)' }}>{event.name}</strong></p>

                {/* Quick amounts */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
                  {QUICK_AMOUNTS.map(a => (
                    <button key={a} onClick={() => { set('amount', a); set('customAmount', '') }} style={{
                      padding: '12px 8px', borderRadius: 12,
                      border: '1.5px solid', borderColor: form.amount === a && !form.customAmount ? 'var(--gold)' : 'rgba(255,255,255,0.1)',
                      background: form.amount === a && !form.customAmount ? 'rgba(212,160,23,0.2)' : 'transparent',
                      color: form.amount === a && !form.customAmount ? 'var(--gold-light)' : 'rgba(255,255,255,0.7)',
                      fontFamily: 'Syne', fontWeight: 600, fontSize: 15, cursor: 'pointer', transition: 'all 0.15s'
                    }}>
                      ₦{a.toLocaleString()}
                    </button>
                  ))}
                </div>

                {/* Custom amount */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.5)', fontSize: 18, fontWeight: 600 }}>₦</span>
                    <input type="number" placeholder="Custom amount" value={form.customAmount} onChange={e => set('customAmount', e.target.value)}
                      style={{ width: '100%', padding: '14px 16px 14px 36px', background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.15)', borderRadius: 12, color: 'white', fontSize: 16 }} />
                  </div>
                </div>

                {/* Name and shoutout */}
                <input className="input-field" placeholder="Your name (optional)" value={form.guestName} onChange={e => set('guestName', e.target.value)}
                  style={{ marginBottom: 10, background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.15)', color: 'white' }} />
                <input className="input-field" placeholder='Shoutout message e.g. "God bless you! 🎉"' value={form.shoutout} onChange={e => set('shoutout', e.target.value)}
                  style={{ marginBottom: 20, background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.15)', color: 'white' }} />

                {error && <div style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)', borderRadius: 10, padding: '10px 14px', marginBottom: 16, color: '#fca5a5', fontSize: 14 }}>{error}</div>}

                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={() => setStep('info')} style={{ padding: '14px 20px', borderRadius: 12, border: '1.5px solid rgba(255,255,255,0.15)', background: 'transparent', color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontSize: 15 }}>←</button>
                  <button className="btn-gold" onClick={() => setStep('spray')} style={{ flex: 1, justifyContent: 'center', padding: 14, fontSize: 16 }}>
                    Continue — ₦{finalAmount.toLocaleString()}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP: Spray */}
          {step === 'spray' && (
            <div className="fade-in" style={{ textAlign: 'center' }}>
              <h2 style={{ fontFamily: 'Syne', fontSize: 24, color: 'white', marginBottom: 8 }}>Spray Time! 🎊</h2>
              <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: 24 }}>Tap the area to spray ₦{finalAmount.toLocaleString()} on {event.name}</p>

              <div ref={sprayAreaRef} onClick={sprayNotes} onTouchStart={sprayNotes}
                style={{
                  height: 280, background: 'rgba(212,160,23,0.08)', border: '2px dashed rgba(212,160,23,0.3)',
                  borderRadius: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', userSelect: 'none', marginBottom: 24, position: 'relative', overflow: 'hidden'
                }}>
                <div style={{ fontSize: 64, marginBottom: 8 }}>{EVENT_EMOJIS[event.type] || '🎊'}</div>
                <div style={{ fontFamily: 'Syne', fontSize: 18, color: 'var(--gold-light)', fontWeight: 700 }}>{event.name}</div>
                <div style={{ fontSize: 28, marginTop: 12, fontFamily: 'Syne', color: 'var(--gold)', fontWeight: 800 }}>₦{finalAmount.toLocaleString()}</div>
                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13, marginTop: 12 }}>Tap anywhere to spray</p>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setStep('amount')} style={{ padding: '14px 20px', borderRadius: 12, border: '1.5px solid rgba(255,255,255,0.15)', background: 'transparent', color: 'rgba(255,255,255,0.6)', cursor: 'pointer' }}>←</button>
                <button className="btn-gold" onClick={handlePay} disabled={processing} style={{ flex: 1, justifyContent: 'center', padding: 16, fontSize: 16 }}>
                  {processing ? 'Sending...' : `Confirm & Send ₦${finalAmount.toLocaleString()} 💸`}
                </button>
              </div>
              {error && <p style={{ color: '#fca5a5', fontSize: 14, marginTop: 12 }}>{error}</p>}
            </div>
          )}

          {/* STEP: Success */}
          {step === 'success' && (
            <div className="fade-in" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 80, marginBottom: 20 }}>🎊</div>
              <h1 style={{ fontFamily: 'Syne', fontSize: 32, fontWeight: 800, color: 'var(--gold-light)', marginBottom: 8 }}>Odogwu!</h1>
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 16, marginBottom: 8 }}>You sprayed</p>
              <div style={{ fontFamily: 'Syne', fontSize: 48, fontWeight: 800, color: 'var(--gold)', marginBottom: 8 }}>
                ₦{finalAmount.toLocaleString()}
              </div>
              <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 16, marginBottom: 32 }}>on <strong style={{ color: 'white' }}>{event.name}</strong> 🎉</p>
              {form.shoutout && (
                <div style={{ background: 'rgba(212,160,23,0.12)', border: '1px solid rgba(212,160,23,0.25)', borderRadius: 14, padding: 14, marginBottom: 28 }}>
                  <p style={{ color: 'rgba(255,255,255,0.8)', fontStyle: 'italic' }}>"{form.shoutout}"</p>
                </div>
              )}
              <button className="btn-gold" onClick={() => { setStep('info'); setForm({ amount: 1000, customAmount: '', guestName: form.guestName, shoutout: '', denom: 1000 }) }}
                style={{ width: '100%', justifyContent: 'center', padding: 16, fontSize: 16, borderRadius: 16 }}>
                Spray Again 💸
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div style={{ padding: '16px 24px', textAlign: 'center', borderTop: '1px solid rgba(212,160,23,0.1)' }}>
        <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>Powered by Odogwu · Payments by Anchor · odogwu.online</p>
      </div>
    </div>
  )
}
