import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { anchor } from '../lib/anchor'
import { useAuth } from '../hooks/useAuth'

export default function OnboardingPage() {
  const { user, refetchProfile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', bvn: '' })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      // Create Anchor wallet
      const anchorRes = await anchor.createAccount({
        firstName: form.firstName,
        lastName: form.lastName,
        email: user.email || '',
        phone: form.phone.startsWith('+') ? form.phone : `+234${form.phone.replace(/^0/, '')}`,
        bvn: form.bvn || null,
      })

      const anchorAccountId = anchorRes?.data?.id || anchorRes?.id || null

      // Save profile to Supabase
      const { error: dbError } = await supabase.from('profiles').upsert({
        id: user.id,
        first_name: form.firstName,
        last_name: form.lastName,
        phone: form.phone,
        anchor_account_id: anchorAccountId,
        created_at: new Date().toISOString(),
      })
      if (dbError) throw dbError

      await refetchProfile()
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 480 }} className="fade-in">
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontFamily: 'Syne', fontSize: 32, fontWeight: 800, color: 'var(--green)', marginBottom: 8 }}>ODOGWU</div>
          <div style={{ width: 60, height: 4, background: 'var(--gold)', borderRadius: 2, margin: '0 auto 20px' }} />
          <h2 style={{ fontSize: 24, color: 'var(--green)', marginBottom: 8 }}>Set up your account</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>We need a few details to create your Odogwu wallet</p>
        </div>

        <div className="card">
          {/* Steps indicator */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
            {[1, 2].map(s => (
              <div key={s} style={{
                flex: 1, height: 4, borderRadius: 2,
                background: s <= step ? 'var(--green)' : '#e8e0d0',
                transition: 'background 0.3s'
              }} />
            ))}
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#dc2626', fontSize: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={step === 1 ? (e) => { e.preventDefault(); setStep(2) } : handleSubmit}>
            {step === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <h3 style={{ fontSize: 17, color: 'var(--green)', marginBottom: 4 }}>Your details</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>First name</label>
                    <input className="input-field" placeholder="Chidi" value={form.firstName} onChange={e => set('firstName', e.target.value)} required />
                  </div>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Last name</label>
                    <input className="input-field" placeholder="Okeke" value={form.lastName} onChange={e => set('lastName', e.target.value)} required />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Phone number</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ background: '#f0ece4', border: '1.5px solid var(--border)', borderRadius: 12, padding: '14px 12px', fontSize: 15, color: 'var(--text-secondary)' }}>🇳🇬 +234</div>
                    <input className="input-field" type="tel" placeholder="080XXXXXXXX" value={form.phone} onChange={e => set('phone', e.target.value)} required style={{ flex: 1 }} />
                  </div>
                </div>
                <button className="btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center', marginTop: 8, padding: 16 }}>
                  Continue →
                </button>
              </div>
            )}

            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <h3 style={{ fontSize: 17, color: 'var(--green)', marginBottom: 4 }}>Wallet verification</h3>
                <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 8 }}>
                  Your BVN is used to verify your identity and create your Odogwu wallet, powered by Anchor. This is secure and required to send/receive money.
                </p>
                <div>
                  <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>BVN (optional for sandbox)</label>
                  <input className="input-field" type="text" placeholder="12345678901" maxLength={11} value={form.bvn} onChange={e => set('bvn', e.target.value)} />
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>11-digit Bank Verification Number</p>
                </div>
                <div style={{ background: 'var(--gold-pale)', border: '1px solid var(--border-gold)', borderRadius: 12, padding: 14, display: 'flex', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>🔒</span>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    Your BVN is encrypted and only used for identity verification. We never store or share it.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                  <button type="button" className="btn-outline" onClick={() => setStep(1)} style={{ flex: 1, justifyContent: 'center' }}>← Back</button>
                  <button type="submit" className="btn-primary" disabled={loading} style={{ flex: 2, justifyContent: 'center', padding: 16 }}>
                    {loading ? 'Creating wallet...' : 'Create my wallet 🎊'}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}
