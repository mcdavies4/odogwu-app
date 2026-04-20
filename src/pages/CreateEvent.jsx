import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import Nav from '../components/Nav'

const EVENT_TYPES = [
  { value: 'wedding', emoji: '💍', label: 'Wedding' },
  { value: 'birthday', emoji: '🎂', label: 'Birthday' },
  { value: 'burial', emoji: '🕊️', label: 'Burial' },
  { value: 'graduation', emoji: '🎓', label: 'Graduation' },
  { value: 'naming', emoji: '👶', label: 'Naming Ceremony' },
  { value: 'other', emoji: '🎊', label: 'Other Celebration' },
]

export default function CreateEvent() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '',
    type: '',
    event_date: '',
    location: '',
    description: '',
  })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.type) { setError('Please select an event type'); return }
    setLoading(true); setError('')
    try {
      const { data, error: dbError } = await supabase.from('events').insert({
        owner_id: user.id,
        celebrant_anchor_id: profile?.anchor_account_id,
        name: form.name,
        type: form.type,
        event_date: form.event_date,
        location: form.location,
        description: form.description,
        total_received: 0,
        spray_count: 0,
        is_active: true,
      }).select().single()

      if (dbError) throw dbError
      navigate(`/event/${data.id}`)
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)' }}>
      <Nav />
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 24px' }} className="fade-in">
        <div style={{ marginBottom: 32 }}>
          <button onClick={() => navigate('/dashboard')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 14, marginBottom: 12, padding: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
            ← Back
          </button>
          <h1 style={{ fontSize: 28, color: 'var(--green)' }}>Create Event</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>Set up your event and get your spray QR code</p>
        </div>

        <div className="card" style={{ borderRadius: 24 }}>
          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#dc2626', fontSize: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Event type */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 10 }}>Event type</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {EVENT_TYPES.map(t => (
                  <button key={t.value} type="button" onClick={() => set('type', t.value)} style={{
                    padding: '14px 8px', borderRadius: 14, border: '1.5px solid',
                    borderColor: form.type === t.value ? 'var(--green)' : 'var(--border)',
                    background: form.type === t.value ? 'var(--green)' : 'white',
                    color: form.type === t.value ? 'white' : 'var(--text-primary)',
                    cursor: 'pointer', transition: 'all 0.15s', textAlign: 'center',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4
                  }}>
                    <span style={{ fontSize: 22 }}>{t.emoji}</span>
                    <span style={{ fontSize: 12, fontWeight: 500 }}>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Event name */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                Celebrant / Event name
              </label>
              <input className="input-field" placeholder="e.g. Chief Balogun's 60th Birthday" value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>

            {/* Date and location */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Event date</label>
                <input className="input-field" type="date" value={form.event_date} onChange={e => set('event_date', e.target.value)} required />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Location</label>
                <input className="input-field" placeholder="e.g. Lekki, Lagos" value={form.location} onChange={e => set('location', e.target.value)} />
              </div>
            </div>

            {/* Description */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Message for guests (optional)</label>
              <textarea className="input-field" rows={3} placeholder="e.g. Join us as we celebrate Mama Ngozi's 70th! Spray with love 💛" value={form.description} onChange={e => set('description', e.target.value)} style={{ resize: 'vertical' }} />
            </div>

            {/* Wallet notice */}
            {!profile?.anchor_account_id && (
              <div style={{ background: 'var(--gold-pale)', border: '1px solid var(--border-gold)', borderRadius: 12, padding: 14 }}>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  ⚠️ Your wallet isn't set up yet. <button type="button" onClick={() => navigate('/onboarding')} style={{ background: 'none', border: 'none', color: 'var(--green)', fontWeight: 600, cursor: 'pointer' }}>Complete setup →</button>
                </p>
              </div>
            )}

            <button className="btn-gold" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: 18, fontSize: 16, marginTop: 4 }}>
              {loading ? 'Creating event...' : '🎊 Create Event & Get QR Code'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
