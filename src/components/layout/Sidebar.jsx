import { ArrowDownRight, X } from 'lucide-react'
import { primary, shortcuts } from '../../config/navigation.js'

export default function Sidebar({ close, activePage }) {
  return <div className="sidebar">
    <div className="brand"><img width="36" height="36" src="/favicon.svg" alt="" />Expense Tracker
      {close && <button onClick={close} aria-label="Close navigation"><X /></button>}
    </div>
    <nav aria-label="Main">
      {primary.map(([name, Icon, id]) => <a key={id} aria-current={activePage === id ? 'page' : undefined} href={`#${id}`} onClick={close}><Icon size={19} />{name}</a>)}
    </nav>
    <nav aria-label="Quick actions">
      <h2>Quick actions</h2>
      {shortcuts.map(([name, Icon, id]) => <a key={id} href={`#${id}`} onClick={close}>
        <Icon size={18} />{name}<ArrowDownRight size={15} />
      </a>)}
    </nav>
    <div className="currency"><strong>₹</strong>Indian Rupee <b>INR</b></div>
  </div>
}
