import { useEffect, useState } from 'react'

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault()
      setDeferred(e)
      setVisible(true)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  if (!visible || !deferred) return null

  return (
    <div className="install-banner">
      <div>
        <strong>Instala Sumaq Park</strong>
        <p>Accede más rápido como app en tu celular</p>
      </div>
      <div className="install-banner__actions">
        <button type="button" className="btn btn--ghost" onClick={() => setVisible(false)}>
          Ahora no
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={async () => {
            deferred.prompt()
            await deferred.userChoice
            setDeferred(null)
            setVisible(false)
          }}
        >
          Instalar
        </button>
      </div>
    </div>
  )
}
