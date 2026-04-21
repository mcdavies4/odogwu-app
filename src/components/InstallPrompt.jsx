import { useState, useEffect } from 'react'

export default function InstallPrompt() {
  const [prompt, setPrompt] = useState(null)
  const [show, setShow] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) return
    if (localStorage.getItem('odogwu_install_dismissed')) return

    // iOS detection
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone
    setIsIOS(ios)
    if (ios) { setTimeout(() => setShow(true), 3000); return }

    // Android / Chrome install prompt
    const handler = (e) => {
      e.preventDefault()
      setPrompt(e)
      setTimeout(() => setShow(true), 2000)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  function dismiss() {
    setShow(false)
    setDismissed(true)
    localStorage.setItem('odogwu_install_dismissed', '1')
  }

  async function install() {
    if (!prompt) return
    prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') setShow(false)
    setPrompt(null)
  }

  if (!show || dismissed) return null

  return (
    <div style={{
      position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 1000,
      padding: '16px 20px 24px',
      background: 'var(--green)',
      borderTop: '1px solid rgba(212,160,23,0.25)',
      borderRadius: '20px 20px 0 0',
      boxShadow: '0 -8px 32px rgba(0,0,0,0.3)',
      animation: 'slideUp 0.35s ease',
    }}>
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <img src="/icons/icon-72.png" alt="Odogwu" style={{ width: 44, height: 44, borderRadius: 10 }} />
          <div>
            <div style={{ fontFamily: 'Syne', fontWeight: 700, color: 'var(--gold-light)', fontSize: 16 }}>Install Odogwu</div>
            <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13 }}>Add to your home screen</div>
          </div>
        </div>
        <button onClick={dismiss} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', fontSize: 22, cursor: 'pointer', padding: 4 }}>×</button>
      </div>

      {isIOS ? (
        <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: 12, padding: 14 }}>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, lineHeight: 1.6 }}>
            Tap <strong style={{ color: 'var(--gold-light)' }}>Share</strong> at the bottom of your browser, then <strong style={{ color: 'var(--gold-light)' }}>"Add to Home Screen"</strong> to install Odogwu.
          </p>
        </div>
      ) : (
        <button onClick={install} className="btn-gold" style={{ width: '100%', justifyContent: 'center', padding: 14, fontSize: 15, borderRadius: 12 }}>
          📲 Install App — It's Free
        </button>
      )}
    </div>
  )
}
