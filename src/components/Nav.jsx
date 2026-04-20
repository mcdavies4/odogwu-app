import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'

export default function Nav() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const links = [
    { path: '/dashboard', label: 'Home', icon: '⬡' },
    { path: '/wallet', label: 'Wallet', icon: '◈' },
    { path: '/create-event', label: 'New Event', icon: '+', primary: true },
  ]

  return (
    <nav style={{
      background: 'var(--green)', padding: '0 32px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      height: 64, position: 'sticky', top: 0, zIndex: 100,
      borderBottom: '1px solid rgba(212,160,23,0.15)'
    }}>
      <div onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer', fontFamily: 'Syne', fontSize: 22, fontWeight: 800, color: 'var(--gold-light)', letterSpacing: '-0.02em' }}>
        ODOGWU
      </div>

      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        {links.map(l => (
          <button key={l.path} onClick={() => navigate(l.path)} style={{
            padding: l.primary ? '8px 20px' : '8px 16px',
            borderRadius: 10, fontSize: 14, fontWeight: 500, cursor: 'pointer',
            border: 'none', transition: 'all 0.2s',
            background: l.primary ? 'var(--gold)' : location.pathname === l.path ? 'rgba(212,160,23,0.15)' : 'transparent',
            color: l.primary ? 'var(--green)' : location.pathname === l.path ? 'var(--gold-light)' : 'rgba(255,255,255,0.6)',
            fontFamily: l.primary ? 'Syne' : 'DM Sans',
          }}>
            {l.label}
          </button>
        ))}

        {/* Avatar */}
        <div onClick={() => supabase.auth.signOut().then(() => navigate('/auth'))} style={{
          width: 36, height: 36, borderRadius: '50%', background: 'rgba(212,160,23,0.2)',
          border: '1.5px solid rgba(212,160,23,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--gold-light)', fontSize: 14, fontWeight: 600, cursor: 'pointer', marginLeft: 8,
          fontFamily: 'Syne'
        }}>
          {profile?.first_name?.[0]?.toUpperCase() || '?'}
        </div>
      </div>
    </nav>
  )
}
