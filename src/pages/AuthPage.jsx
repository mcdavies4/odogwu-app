import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function AuthPage() {
  const [mode, setMode] = useState('login') // login | signup
  const [authType, setAuthType] = useState('email') // email | phone
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', phone: '', otp: '' })
  const navigate = useNavigate()

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function handleEmailAuth(e) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email: form.email, password: form.password })
        if (error) throw error
        navigate('/onboarding')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password })
        if (error) throw error
        navigate('/dashboard')
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  async function handlePhoneAuth(e) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      if (!otpSent) {
        const phone = form.phone.startsWith('+') ? form.phone : `+234${form.phone.replace(/^0/, '')}`
        const { error } = await supabase.auth.signInWithOtp({ phone })
        if (error) throw error
        setOtpSent(true)
      } else {
        const phone = form.phone.startsWith('+') ? form.phone : `+234${form.phone.replace(/^0/, '')}`
        const { error } = await supabase.auth.verifyOtp({ phone, token: form.otp, type: 'sms' })
        if (error) throw error
        navigate('/onboarding')
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--cream)' }}>
      {/* Left panel — brand */}
      <div style={{
        width: '44%', background: 'var(--green)', display: 'flex', flexDirection: 'column',
        justifyContent: 'space-between', padding: '48px', position: 'relative', overflow: 'hidden'
      }} className="desktop-only">
        {/* Background pattern */}
        <div style={{ position: 'absolute', inset: 0, opacity: 0.06 }}>
          {[...Array(8)].map((_, i) => (
            <div key={i} style={{
              position: 'absolute', width: 200, height: 200, borderRadius: '50%',
              border: '1px solid var(--gold)',
              top: `${(i * 27) % 100}%`, left: `${(i * 37) % 100}%`,
              transform: 'translate(-50%,-50%)'
            }} />
          ))}
        </div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontFamily: 'Syne', fontSize: 36, fontWeight: 800, color: 'var(--gold-light)', letterSpacing: '-0.03em' }}>
            ODOGWU
          </div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginTop: 4 }}>
            Spray Money. Feel the Vibe.
          </div>
        </div>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: 32, fontFamily: 'Syne', fontWeight: 700, color: 'white', lineHeight: 1.2, marginBottom: 16 }}>
            The Owambe<br />experience,<br /><span style={{ color: 'var(--gold-light)' }}>now digital.</span>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 15, lineHeight: 1.7 }}>
            Spray naira on your celebrant at any event — weddings, birthdays, burials, graduations — without a single note of cash.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, position: 'relative', zIndex: 1 }}>
          {['🎊 Weddings', '🎂 Birthdays', '🎓 Graduations'].map(tag => (
            <div key={tag} style={{
              padding: '8px 14px', background: 'rgba(212,160,23,0.15)',
              border: '1px solid rgba(212,160,23,0.3)', borderRadius: 100,
              color: 'var(--gold-light)', fontSize: 13
            }}>{tag}</div>
          ))}
        </div>
      </div>

      {/* Right panel — form */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
        <div style={{ width: '100%', maxWidth: 420 }} className="fade-in">
          {/* Mobile logo */}
          <div style={{ fontFamily: 'Syne', fontSize: 28, fontWeight: 800, color: 'var(--green)', marginBottom: 32, textAlign: 'center' }}
            className="mobile-only">
            ODOGWU
          </div>

          <h2 style={{ fontSize: 28, marginBottom: 8, color: 'var(--green)' }}>
            {mode === 'login' ? 'Welcome back' : 'Join Odogwu'}
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 32, fontSize: 15 }}>
            {mode === 'login' ? 'Log into your account to continue' : 'Create your account. It\'s free.'}
          </p>

          {/* Auth type toggle */}
          <div style={{ display: 'flex', background: '#f0ece4', borderRadius: 12, padding: 4, marginBottom: 28, gap: 4 }}>
            {['email', 'phone'].map(t => (
              <button key={t} onClick={() => { setAuthType(t); setError(''); setOtpSent(false) }} style={{
                flex: 1, padding: '10px', borderRadius: 10, fontSize: 14, fontWeight: 500,
                background: authType === t ? 'white' : 'transparent',
                color: authType === t ? 'var(--green)' : 'var(--text-muted)',
                boxShadow: authType === t ? 'var(--shadow)' : 'none',
                transition: 'all 0.2s', border: 'none'
              }}>
                {t === 'email' ? '✉️ Email' : '📱 Phone'}
              </button>
            ))}
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#dc2626', fontSize: 14 }}>
              {error}
            </div>
          )}

          {authType === 'email' ? (
            <form onSubmit={handleEmailAuth} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Email address</label>
                <input className="input-field" type="email" placeholder="you@example.com" value={form.email} onChange={e => set('email', e.target.value)} required />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Password</label>
                <input className="input-field" type="password" placeholder="••••••••" value={form.password} onChange={e => set('password', e.target.value)} required />
              </div>
              <button className="btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 8, fontSize: 16, padding: '16px' }}>
                {loading ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePhoneAuth} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {!otpSent ? (
                <div>
                  <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Phone number</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ background: '#f0ece4', border: '1.5px solid var(--border)', borderRadius: 12, padding: '14px 12px', fontSize: 15, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>🇳🇬 +234</div>
                    <input className="input-field" type="tel" placeholder="080XXXXXXXX" value={form.phone} onChange={e => set('phone', e.target.value)} required style={{ flex: 1 }} />
                  </div>
                </div>
              ) : (
                <div>
                  <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Enter OTP sent to your phone</label>
                  <input className="input-field" type="text" placeholder="123456" maxLength={6} value={form.otp} onChange={e => set('otp', e.target.value)} required style={{ letterSpacing: '0.3em', fontSize: 20, textAlign: 'center' }} />
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 8 }}>Didn't get it? <button type="button" onClick={() => setOtpSent(false)} style={{ background: 'none', border: 'none', color: 'var(--green)', cursor: 'pointer', fontWeight: 500 }}>Resend</button></p>
                </div>
              )}
              <button className="btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', marginTop: 8, fontSize: 16, padding: '16px' }}>
                {loading ? 'Please wait...' : otpSent ? 'Verify OTP' : 'Send OTP'}
              </button>
            </form>
          )}

          <div style={{ textAlign: 'center', marginTop: 28, fontSize: 15, color: 'var(--text-muted)' }}>
            {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
            <button onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError('') }} style={{ background: 'none', border: 'none', color: 'var(--green)', fontWeight: 600, cursor: 'pointer', fontSize: 15 }}>
              {mode === 'login' ? 'Sign up' : 'Log in'}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .desktop-only { display: none !important; }
        }
        @media (min-width: 769px) {
          .mobile-only { display: none !important; }
        }
      `}</style>
    </div>
  )
}
