import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { anchor } from '../lib/anchor'
import Nav from '../components/Nav'

const EVENT_TYPES = {
  wedding: { emoji: '💍', label: 'Wedding' },
  birthday: { emoji: '🎂', label: 'Birthday' },
  burial: { emoji: '🕊️', label: 'Burial' },
  graduation: { emoji: '🎓', label: 'Graduation' },
  naming: { emoji: '👶', label: 'Naming Ceremony' },
  other: { emoji: '🎊', label: 'Celebration' },
}

export default function Dashboard() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [events, setEvents] = useState([])
  const [balance, setBalance] = useState(null)
  const [recentSprays, setRecentSprays] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    fetchDashboard()

    // Realtime: listen for new sprays across my events
    const channel = supabase
      .channel('dashboard-sprays')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sprays' }, (payload) => {
        setRecentSprays(prev => [payload.new, ...prev].slice(0, 10))
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [user])

  async function fetchDashboard() {
    setLoading(true)
    const [eventsRes, spraysRes] = await Promise.all([
      supabase.from('events').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }),
      supabase.from('sprays').select('*, events(name)').eq('celebrant_id', user.id).order('created_at', { ascending: false }).limit(10),
    ])
    setEvents(eventsRes.data || [])
    setRecentSprays(spraysRes.data || [])

    if (profile?.anchor_account_id) {
      try {
        const balRes = await anchor.getBalance(profile.anchor_account_id)
        setBalance(balRes?.data?.availableBalance || balRes?.availableBalance || 0)
      } catch {}
    }
    setLoading(false)
  }

  const totalReceived = recentSprays.reduce((s, r) => s + (r.amount || 0), 0)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)' }}>
      <Nav />
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 24px' }} className="fade-in">
        {/* Greeting */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 28, color: 'var(--green)' }}>
            Hey {profile?.first_name || 'Odogwu'} 👋
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Here's what's happening with your events</p>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
          {/* Wallet balance */}
          <div style={{
            background: 'var(--green)', borderRadius: 20, padding: 24, color: 'white',
            gridColumn: 'span 2', position: 'relative', overflow: 'hidden', cursor: 'pointer'
          }} onClick={() => navigate('/wallet')}>
            <div style={{ position: 'absolute', right: -20, top: -20, width: 120, height: 120, borderRadius: '50%', background: 'rgba(212,160,23,0.1)' }} />
            <div style={{ position: 'absolute', right: 20, bottom: -30, width: 80, height: 80, borderRadius: '50%', background: 'rgba(212,160,23,0.08)' }} />
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 8 }}>Wallet Balance</p>
            <div style={{ fontFamily: 'Syne', fontSize: 36, fontWeight: 800, color: 'var(--gold-light)' }}>
              {balance === null ? '---' : `₦${(balance / 100).toLocaleString()}`}
            </div>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 8 }}>Tap to fund or withdraw →</p>
          </div>

          <div className="card" style={{ borderRadius: 20 }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>Events created</p>
            <div style={{ fontFamily: 'Syne', fontSize: 36, fontWeight: 800, color: 'var(--green)' }}>{events.length}</div>
          </div>

          <div className="card" style={{ borderRadius: 20 }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>Total received</p>
            <div style={{ fontFamily: 'Syne', fontSize: 28, fontWeight: 800, color: 'var(--green)' }}>₦{totalReceived.toLocaleString()}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24, alignItems: 'start' }}>
          {/* My Events */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: 20, color: 'var(--green)' }}>My Events</h2>
              <button className="btn-gold" onClick={() => navigate('/create-event')} style={{ padding: '10px 20px', fontSize: 14 }}>
                + Create Event
              </button>
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Loading...</div>
            ) : events.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: 48, borderRadius: 20 }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>🎊</div>
                <h3 style={{ fontSize: 18, color: 'var(--green)', marginBottom: 8 }}>No events yet</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>Create your first event and share your QR code</p>
                <button className="btn-primary" onClick={() => navigate('/create-event')}>Create Event</button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {events.map(ev => (
                  <div key={ev.id} className="card" style={{ borderRadius: 16, cursor: 'pointer', transition: 'transform 0.15s', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                    onClick={() => navigate(`/event/${ev.id}`)}
                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'none'}>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                      <div style={{ width: 48, height: 48, borderRadius: 14, background: 'var(--gold-pale)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>
                        {EVENT_TYPES[ev.type]?.emoji || '🎊'}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>{ev.name}</div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                          {EVENT_TYPES[ev.type]?.label} · {new Date(ev.event_date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontFamily: 'Syne', fontWeight: 700, color: 'var(--green)', fontSize: 16 }}>₦{(ev.total_received || 0).toLocaleString()}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>sprayed</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live spray feed */}
          <div>
            <h2 style={{ fontSize: 20, color: 'var(--green)', marginBottom: 16 }}>Live Feed 🔴</h2>
            <div className="card" style={{ borderRadius: 20, padding: 16 }}>
              {recentSprays.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)', fontSize: 14 }}>
                  Sprays will appear here in real time
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {recentSprays.map((s, i) => (
                    <div key={s.id || i} style={{
                      padding: '12px 0', borderBottom: i < recentSprays.length - 1 ? '1px solid var(--border)' : 'none',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                    }}>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 14, color: 'var(--text-primary)' }}>{s.guest_name || 'Anonymous'}</div>
                        {s.shoutout && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, fontStyle: 'italic' }}>"{s.shoutout}"</div>}
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{s.events?.name}</div>
                      </div>
                      <div style={{ fontFamily: 'Syne', fontWeight: 700, color: 'var(--green)', fontSize: 15, whiteSpace: 'nowrap' }}>
                        +₦{(s.amount || 0).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`@media (max-width: 768px) { .grid-two { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  )
}
