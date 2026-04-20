# Odogwu 🎊
### Spray Money. Feel the Vibe.

Odogwu is a Nigerian fintech web app that digitises the Owambe money-spraying tradition. Guests scan a QR code or tap an NFC link at an event to instantly spray money to the celebrant — powered by Anchor wallets.

**Live at:** odogwu.online

---

## Stack
- React + Vite (frontend)
- Supabase (auth, database, realtime)
- Anchor (getanchor.co) — wallet infrastructure
- Vercel (deployment)

---

## Setup

### 1. Supabase Schema
Run `supabase-schema.sql` in your Supabase SQL Editor.  
This creates: `profiles`, `events`, `sprays` tables with RLS + Realtime.

### 2. Install & Run
```bash
npm install
npm run dev
```

### 3. Deploy to Vercel
```bash
npm install -g vercel
vercel --prod
```
Then set your custom domain to `odogwu.online` in the Vercel dashboard.

---

## User Flow

### Celebrant
1. Sign up → complete onboarding (Anchor wallet created)
2. Create event → get QR code
3. Share QR code at the party
4. Watch sprays come in live on event page
5. Cashout via wallet page

### Guest
1. Scan QR code → land on spray page
2. See event details and total sprayed so far
3. Pick amount + add shoutout message
4. Tap to spray (animated) → confirm
5. Money moves via Anchor transfer

---

## Anchor Sandbox
API Key and Business ID are configured in `src/lib/anchor.js`.  
Swap `https://api.sandbox.getanchor.co` → `https://api.getanchor.co` when going live.

---

## Key Files
```
src/
  lib/
    supabase.js       — Supabase client
    anchor.js         — Anchor API wrapper
  hooks/
    useAuth.jsx       — Auth context
  pages/
    AuthPage.jsx      — Login / signup
    OnboardingPage.jsx — Profile + wallet setup
    Dashboard.jsx     — Home screen
    CreateEvent.jsx   — New event form
    EventPage.jsx     — QR code + live feed
    SprayPage.jsx     — Guest spray experience
    WalletPage.jsx    — Balance, fund, history
  components/
    Nav.jsx           — Top navigation
```
