import { Film } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { api, type Session } from './api'
import { Auth } from './Auth'
import { Catalog } from './Catalog'
import './styles.css'

const sessionKey = 'greenlight-session'

function restoreSession(): Session | null {
  try {
    const session: Session = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null')
    return session?.token && Date.parse(session.expiry) > Date.now() ? session : null
  } catch {
    return null
  }
}

function App() {
  const [session, setSession] = useState(restoreSession)
  const [connection, setConnection] = useState<'checking' | 'online' | 'offline'>('checking')
  const [sessionMessage, setSessionMessage] = useState('')
  const [needsActivation, setNeedsActivation] = useState(false)

  const saveSession = useCallback((next: Session | null, message = '', activate = false) => {
    setSession(next)
    setSessionMessage(message)
    setNeedsActivation(activate)
    try {
      if (next) sessionStorage.setItem(sessionKey, JSON.stringify(next))
      else sessionStorage.removeItem(sessionKey)
    } catch {
      // The active session still works when browser storage is unavailable.
    }
  }, [])

  const onUnauthorized = useCallback(
    () => saveSession(null, 'Your session ended. Please sign in again.'),
    [saveSession],
  )
  const onActivationRequired = useCallback(
    () => saveSession(null, 'Activate your account before browsing the catalog.', true),
    [saveSession],
  )

  useEffect(() => {
    const controller = new AbortController()
    api('/healthcheck', { signal: controller.signal }).then(
      () => setConnection('online'),
      () => { if (!controller.signal.aborted) setConnection('offline') },
    )
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!session) return
    const timer = window.setTimeout(
      () => saveSession(null, 'Your session expired. Please sign in again.'),
      Math.max(0, Date.parse(session.expiry) - Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [saveSession, session])

  const connectionLabel = {
    checking: 'Checking API',
    online: 'API connected',
    offline: 'API unavailable',
  }[connection]

  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="brand">
          <span className="brand-mark"><Film size={19} strokeWidth={2.1} aria-hidden="true" /></span>
          <span>greenlight<span className="brand-period">.</span></span>
        </div>
        <div className="flex items-center gap-4 sm:gap-6">
          <span className="connection" role="status">
            <span className={`connection-dot ${connection}`} />
            {connectionLabel}
          </span>
          {session && <button className="secondary-button" onClick={() => saveSession(null)}>Sign out</button>}
        </div>
      </header>
      {session
        ? <Catalog
            token={session.token}
            onUnauthorized={onUnauthorized}
            onActivationRequired={onActivationRequired}
          />
        : <Auth onSignIn={saveSession} sessionMessage={sessionMessage} needsActivation={needsActivation} />}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
