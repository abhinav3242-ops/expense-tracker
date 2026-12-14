import { useEffect, useRef } from 'react'
import { CalendarDays, Menu } from 'lucide-react'
import Sidebar from './Sidebar.jsx'
import '../../styles/layout.css'

export default function AppShell({ children, period, title, activePage, isSample, onStartTracking, storageError }) {
  const drawer = useRef(null)
  const close = () => drawer.current.close()
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])

  return <>
    <a href={`#${activePage}`} className="skip" onClick={event => { event.preventDefault(); document.querySelector('main').focus() }}>Skip to main content</a>
    <aside><Sidebar activePage={activePage} /></aside>
    <dialog ref={drawer} className="navigation-drawer" aria-label="Navigation" onClick={event => {
      if (event.target === event.currentTarget) close()
    }}>
      <Sidebar close={close} activePage={activePage} />
    </dialog>
    <main id={activePage} tabIndex={-1}>
      <header>
        <button className="navigation-button" aria-haspopup="dialog" aria-label="Open navigation" onClick={() => drawer.current.showModal()}><Menu /></button>
        <h1>{title}</h1>
        {isSample && <span className="sample">Sample data</span>}
        {activePage === 'dashboard' && <span className="period"><CalendarDays size={17} />{period}</span>}
        {isSample && (activePage === 'dashboard' || activePage === 'analytics') &&
          <button className="start-tracking" onClick={onStartTracking} disabled={Boolean(storageError)}>Start tracking</button>}
      </header>
      {storageError && <p className="storage-message" role="alert">{storageError}</p>}
      {children}
    </main>
  </>
}
