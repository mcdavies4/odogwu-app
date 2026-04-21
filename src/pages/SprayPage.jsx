import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000, 20000]
const EVENT_EMOJIS = { wedding: '💍', birthday: '🎂', burial: '🕊️', graduation: '🎓', naming: '👶', other: '🎊' }
const SUPABASE_URL = 'https://mnmneogcgxxxuaoafnri.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1ubW5lb2djZ3h4eHVhb2FmbnJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzNTE5MTIsImV4cCI6MjA5MTkyNzkxMn0.dn5RobP4JinmtsBKWu-9XCXujfEZ-mDy0qTq8XjFBMI'

function NairaNote({ x, y }) {
  const rot = Math.random() * 60 - 30
  const dx = (Math.random() * 140 - 70) + 'px'
  return (
    <div style={{
      position: 'fixed', left: x, top: y, pointerEvents: 'none', zIndex: 9999,
      '--rot': `${rot}deg`, '--dx': dx,
      animation: 'flyNote 1.3s ease-out forwards', fontSize: 26, userSelect: 'none',
    }}>💵</div>
  )
}

function Confetti() {
  const pieces = [...Array(40)].map((_, i) => ({
    id: i, x: Math.random() * 100, delay: Math.random() * 2,
    color: ['#d4a017','#0a3d2b','#f0c040','#fff','#fdf3d0','#e8f5e9'][i % 6],
    size: Math.random() * 10 + 4, shape: i % 3 === 0 ? '50%' : '2px',
  }))
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9998, overflow: 'hidden' }}>
      {pieces.map(p => (
        <div key={p.id} style={{
          position: 'absolute', left: `${p.x}%`, top: -12,
          width: p.size, height: p.size, background: p.color, borderRadius: p.shape,
          animation: `confetti-fall ${2 + Math.random()}s ${p.delay}s ease-in forwards`,
        }} />
      ))}
    </div>
  )
}

function Countdown({ expiresAt }) {
  const [remaining, setRemaining] = useState('')
  useEffect(() => {
    if (!expiresAt) return
    const tick = () => {
      const diff = new Date(expiresAt) - new Date()
      if (diff <= 0) { setRemaining('Expired'); return }
      const m = Math.floor(diff / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      setRemaining(`${m}:${s.toString().padStart(2, '0')}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [expiresAt])
  if (!expiresAt) return null
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(212,160,23,0.15)', border: '1px solid rgba(212,160,23,0.3)', borderRadius: 20, padding: '4px 12px' }}>
      <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#f0c040', animation: 'pulse-gold 1.5s infinite' }} />
      <span style={{ fontSize: 13, color: 'var(--gold-light)', fontFamily: 'Syne', fontWeight: 600 }}>
        Expires {remaining}
      </span>
    </div>
  )
}

export default function SprayPage() {
  const { eventId } = useParams()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState('info')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [notes, setNotes] = useState([])
  const [showConfetti, setShowConfetti] = useState(false)
  const [copied, setCopied] = useState(false)
  const [form, setForm] = useState({ amount: 1000, customAmount: '', guestName: '', shoutout: '' })
  const [paymentDetails, setPaymentDetails] = useState(null)
  const [sprayId, setSprayId] = useState(null)
  const pollRef = useRef(null)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const finalAmount = form.customAmount ? parseInt(form.customAmount) || 0 : form.amount

  useEffect(() => {
    supabase.from('events')
      .select('*, profiles!events_owner_id_fkey(first_name, last_name, anchor_account_id)')
      .eq('id', eventId).single()
      .then(({ data }) => { setEvent(data); setLoading(false) })
  }, [eventId])

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current) }, [])

  function startPolling(id) {
    if (pollRef.current) clearInterval(pollRef.current)
    pollRef.current = setInterval(async () => {
      try {
        const resp = await fetch(
          `${SUPABASE_URL}/functions/v1/check-spray-status?sprayId=${id}`,
          { headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}` } }
        )
        const data = await resp.json()
        if (data.status === 'completed') {
          clearInterval(pollRef.current)
          setStep('success')
          setShowConfetti(true)
          setTimeout(() => setShowConfetti(false), 4000)
          const newNotes = [...Array(10)].map((_, i) => ({
            id: Date.now() + i,
            x: Math.random() * window.innerWidth,
            y: window.innerHeight * 0.35,
          }))
          setNotes(newNotes)
          setTimeout(() => setNotes([]), 1600)
        } else if (data.status === 'expired') {
          clearInterval(pollRef.current)
          setStep('expired')
        }
      } catch {}
    }, 5000)
  }

  async function initiateSpray() {
    if (!finalAmount || finalAmount < 100) { setError('Minimum spray is ₦100'); return }
    setProcessing(true); setError('')
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/initiate-spray`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          eventId, amount: finalAmount,
          guestName: form.guestName || 'Anonymous',
          shoutout: form.shoutout || null,
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setPaymentDetails(data)
      setSprayId(data.sprayId)
      setStep('pay')
      startPolling(data.sprayId)
    } catch (err) {
      setError(err.message || 'Could not initiate payment. Try again.')
    }
    setProcessing(false)
  }

  function copyAccount() {
    navigator.clipboard.writeText(paymentDetails?.accountNumber || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  function reset() {
    if (pollRef.current) clearInterval(pollRef.current)
    setStep('info'); setPaymentDetails(null); setSprayId(null)
    setForm(f => ({ amount: 1000, customAmount: '', guestName: f.guestName, shoutout: '' }))
    setError(''); setShowConfetti(false)
  }

  if (loading) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--green)', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontFamily: 'Syne', fontSize: 32, fontWeight: 800, color: 'var(--gold-light)' }}>ODOGWU</div>
      <div style={{ display: 'flex', gap: 6 }}>
        {[0,1,2].map(i => <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--gold)', animation: `pulse-gold 1.2s ${i*0.2}s infinite` }} />)}
      </div>
    </div>
  )

  if (!event) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--green)', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 48 }}>😕</div>
      <div style={{ fontFamily: 'Syne', fontSize: 22, color: 'white' }}>Event not found</div>
    </div>
  )

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--green)', display: 'flex', flexDirection: 'column' }}>
      {notes.map(n => <NairaNote key={n.id} {...n} />)}
      {showConfetti && <Confetti />}

      <div style={{ padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(212,160,23,0.12)' }}>
        <div style={{ fontFamily: 'Syne', fontSize: 22, fontWeight: 800, color: 'var(--gold-light)' }}>ODOGWU</div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>Spray Money. Feel the Vibe.</div>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '28px 20px' }}>
        <div style={{ width: '100%', maxWidth: 420 }}>

          {/* INFO */}
          {step === 'info' && (
            <div className="fade-in" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 60, marginBottom: 12 }}>{EVENT_EMOJIS[event.type] || '🎊'}</div>
              <h1 style={{ fontFamily: 'Syne', fontSize: 26, fontWeight: 800, color: 'white', marginBottom: 6, lineHeight: 1.2 }}>{event.name}</h1>
              {event.location && <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 4 }}>📍 {event.location}</p>}
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, marginBottom: 20 }}>
                {new Date(event.event_date).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              {event.description && (
                <div style={{ background: 'rgba(212,160,23,0.1)', border: '1px solid rgba(212,160,23,0.2)', borderRadius: 14, padding: 14, marginBottom: 20 }}>
                  <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 14, fontStyle: 'italic', lineHeight: 1.6 }}>"{event.description}"</p>
                </div>
              )}
              <div style={{ display: 'flex', background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '14px 20px', marginBottom: 28, justifyContent: 'space-around' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'Syne', fontSize: 20, fontWeight: 800, color: 'var(--gold-light)' }}>₦{(event.total_received || 0).toLocaleString()}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>Total sprayed</div>
                </div>
                <div style={{ width: 1, background: 'rgba(255,255,255,0.08)' }} />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'Syne', fontSize: 20, fontWeight: 800, color: 'var(--gold-light)' }}>{event.spray_count || 0}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>Sprayers</div>
                </div>
              </div>
              <button className="btn-gold" onClick={() => setStep('amount')} style={{ width: '100%', justifyContent: 'center', padding: '18px', fontSize: 17, borderRadius: 16 }}>
                💸 Spray Money
              </button>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.2)', marginTop: 14 }}>Pay via bank transfer · No app download needed</p>
            </div>
          )}

          {/* AMOUNT */}
          {step === 'amount' && (
            <div className="fade-in">
              <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 20, padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <button onClick={() => setStep('info')} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', fontSize: 20, padding: 0 }}>←</button>
                  <div>
                    <h2 style={{ fontFamily: 'Syne', fontSize: 20, color: 'white', lineHeight: 1 }}>How much to spray?</h2>
                    <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 3 }}>for {event.name}</p>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
                  {QUICK_AMOUNTS.map(a => (
                    <button key={a} onClick={() => { set('amount', a); set('customAmount', '') }} style={{
                      padding: '13px 8px', borderRadius: 12, border: '1.5px solid',
                      borderColor: form.amount === a && !form.customAmount ? 'var(--gold)' : 'rgba(255,255,255,0.1)',
                      background: form.amount === a && !form.customAmount ? 'rgba(212,160,23,0.18)' : 'transparent',
                      color: form.amount === a && !form.customAmount ? 'var(--gold-light)' : 'rgba(255,255,255,0.65)',
                      fontFamily: 'Syne', fontWeight: 600, fontSize: 14, cursor: 'pointer', transition: 'all 0.15s',
                    }}>₦{a.toLocaleString()}</button>
                  ))}
                </div>
                <div style={{ position: 'relative', marginBottom: 16 }}>
                  <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)', fontSize: 17 }}>₦</span>
                  <input type="number" inputMode="numeric" placeholder="Other amount" value={form.customAmount}
                    onChange={e => { set('customAmount', e.target.value); set('amount', 0) }}
                    style={{ width: '100%', padding: '13px 14px 13px 32px', background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.12)', borderRadius: 12, color: 'white', fontSize: 16, outline: 'none' }} />
                </div>
                <input placeholder="Your name (so they know it's from you)" value={form.guestName} onChange={e => set('guestName', e.target.value)}
                  style={{ width: '100%', padding: '13px 14px', background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.12)', borderRadius: 12, color: 'white', fontSize: 14, outline: 'none', marginBottom: 10 }} />
                <input placeholder='Shoutout — "God bless you! 🎉"' value={form.shoutout} onChange={e => set('shoutout', e.target.value)}
                  style={{ width: '100%', padding: '13px 14px', background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.12)', borderRadius: 12, color: 'white', fontSize: 14, outline: 'none', marginBottom: 20 }} />
                {error && <div style={{ background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 10, padding: '10px 14px', marginBottom: 14, color: '#fca5a5', fontSize: 13 }}>{error}</div>}
                <button className="btn-gold" onClick={initiateSpray} disabled={processing || finalAmount < 100}
                  style={{ width: '100%', justifyContent: 'center', padding: '16px', fontSize: 16, borderRadius: 14, opacity: finalAmount < 100 ? 0.5 : 1 }}>
                  {processing ? 'Getting account number...' : `Continue — ₦${finalAmount.toLocaleString()}`}
                </button>
              </div>
            </div>
          )}

          {/* PAY */}
          {step === 'pay' && paymentDetails && (
            <div className="fade-in">
              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                <h2 style={{ fontFamily: 'Syne', fontSize: 22, color: 'white', marginBottom: 6 }}>Transfer to pay</h2>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>
                  Open your bank app and send <strong style={{ color: 'var(--gold-light)' }}>₦{finalAmount.toLocaleString()}</strong> to:
                </p>
              </div>

              {/* Account card */}
              <div style={{ background: 'rgba(212,160,23,0.08)', border: '1.5px solid rgba(212,160,23,0.25)', borderRadius: 20, padding: 24, marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                  <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Bank</span>
                  <span style={{ fontWeight: 600, color: 'white', fontSize: 15 }}>{paymentDetails.bankName}</span>
                </div>
                <div style={{ textAlign: 'center', marginBottom: 18 }}>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Account Number</div>
                  <div style={{ fontFamily: 'Syne', fontSize: 38, fontWeight: 800, color: 'var(--gold-light)', letterSpacing: '0.1em', lineHeight: 1 }}>
                    {paymentDetails.accountNumber}
                  </div>
                  <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.55)', marginTop: 8 }}>{paymentDetails.accountName}</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 14, borderTop: '1px solid rgba(212,160,23,0.15)' }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Amount</div>
                    <div style={{ fontFamily: 'Syne', fontWeight: 700, color: 'white', fontSize: 18 }}>₦{finalAmount.toLocaleString()}</div>
                  </div>
                  <Countdown expiresAt={paymentDetails.expiresAt} />
                </div>
              </div>

              <button onClick={copyAccount} style={{
                width: '100%', padding: '14px', borderRadius: 14, marginBottom: 12,
                border: '1.5px solid rgba(255,255,255,0.15)',
                background: copied ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.05)',
                color: copied ? '#86efac' : 'rgba(255,255,255,0.8)',
                fontSize: 15, cursor: 'pointer', fontFamily: 'Syne', fontWeight: 600, transition: 'all 0.2s'
              }}>
                {copied ? '✓ Copied!' : '⎘ Copy account number'}
              </button>

              {/* Waiting pulse */}
              <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                  {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--gold)', animation: `pulse-gold 1.2s ${i*0.2}s ease-in-out infinite` }} />)}
                </div>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', lineHeight: 1.5 }}>
                  Waiting for your transfer. This page updates automatically once payment is confirmed.
                </p>
              </div>

              {form.shoutout && (
                <div style={{ marginTop: 12, background: 'rgba(212,160,23,0.07)', border: '1px solid rgba(212,160,23,0.15)', borderRadius: 12, padding: 12, textAlign: 'center' }}>
                  <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 13 }}>Your shoutout: <em style={{ color: 'rgba(255,255,255,0.7)' }}>"{form.shoutout}"</em></p>
                </div>
              )}

              <button onClick={() => { setStep('amount'); if (pollRef.current) clearInterval(pollRef.current) }}
                style={{ width: '100%', padding: '12px', marginTop: 14, background: 'none', border: 'none', color: 'rgba(255,255,255,0.25)', fontSize: 13, cursor: 'pointer' }}>
                ← Change amount
              </button>
            </div>
          )}

          {/* SUCCESS */}
          {step === 'success' && (
            <div className="fade-in" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 80, marginBottom: 16 }}>🎊</div>
              <h1 style={{ fontFamily: 'Syne', fontSize: 34, fontWeight: 800, color: 'var(--gold-light)', marginBottom: 8 }}>Odogwu!</h1>
              <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 16, marginBottom: 6 }}>Payment confirmed 🔥</p>
              <div style={{ fontFamily: 'Syne', fontSize: 48, fontWeight: 800, color: 'var(--gold)', marginBottom: 8 }}>₦{finalAmount.toLocaleString()}</div>
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 16, marginBottom: 28 }}>
                sprayed on <strong style={{ color: 'white' }}>{event.name}</strong>
              </p>
              {form.shoutout && (
                <div style={{ background: 'rgba(212,160,23,0.12)', border: '1px solid rgba(212,160,23,0.25)', borderRadius: 14, padding: 14, marginBottom: 28 }}>
                  <p style={{ color: 'rgba(255,255,255,0.8)', fontStyle: 'italic', fontSize: 15 }}>"{form.shoutout}"</p>
                  {form.guestName && <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 6 }}>— {form.guestName}</p>}
                </div>
              )}
              <button className="btn-gold" onClick={reset} style={{ width: '100%', justifyContent: 'center', padding: 16, fontSize: 16, borderRadius: 16 }}>
                Spray Again 💸
              </button>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.2)', marginTop: 16 }}>Want your own spray page? Visit odogwu.online</p>
            </div>
          )}

          {/* EXPIRED */}
          {step === 'expired' && (
            <div className="fade-in" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>⏱️</div>
              <h2 style={{ fontFamily: 'Syne', fontSize: 22, color: 'white', marginBottom: 8 }}>Account number expired</h2>
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
                The account expired before payment was received. No money was charged.
              </p>
              <button className="btn-gold" onClick={reset} style={{ width: '100%', justifyContent: 'center', padding: 16, fontSize: 16, borderRadius: 16 }}>
                Try Again
              </button>
            </div>
          )}

        </div>
      </div>

      <div style={{ padding: '14px 24px', textAlign: 'center', borderTop: '1px solid rgba(212,160,23,0.08)' }}>
        <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)' }}>Powered by Odogwu · Payments by Anchor · odogwu.online</p>
      </div>
    </div>
  )
}
